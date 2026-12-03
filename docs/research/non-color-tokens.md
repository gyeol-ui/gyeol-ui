# 타이포그래피·그림자·focus ring·motion 토큰의 Figma 표현과 export

[#135](https://github.com/gyeol-ui/gyeol-ui/issues/135)의 조사 결과다. 사실만 적고 추천은 하지 않는다. 조사일은 2026-12-01이다. "미확인"이라고 적은 것은 1차 출처로 확인하지 못한 것이다. Figma 파일은 고치지 않았다.

## 요약

- Figma Variables의 타입은 지금 여섯 개다: `COLOR`, `FLOAT`, `STRING`, `BOOLEAN`, `TIMING`, `EASING`. 복합 값(그림자 하나, 타이포그래피 한 벌)을 담는 변수 타입은 없고, 복합은 Text Style과 Effect Style이 맡는다. 스타일의 각 칸(font family, size, weight, line height, letter spacing, 그림자의 color, x, y, blur, spread)에 변수를 바인딩할 수 있다.
- Figma 기본 DTCG export는 variable collection의 mode 단위로만 동작한다. Help Center는 import 규칙만 자세히 적고, export에서 `STRING`/`BOOLEAN`/`TIMING`/`EASING`이 어떤 `$type`으로 나오는지와 Text/Effect Style이 나오는지는 적지 않는다(미확인).
- 이 저장소의 토큰 내보내기 플러그인은 `COLOR`와 `FLOAT`만 내보내고 나머지 타입이면 오류를 던진다. 검증 규칙 `number-category`는 `number`를 `spacing`, `radius` 범주에만 허용한다. Style은 읽지 않는다.
- Style Dictionary 5.8.0의 `css` transformGroup은 `typography`, `shadow`, `transition`, `border`를 CSS shorthand 문자열 하나로, `duration`을 초(`0.15s`)로, `cubicBezier`를 `cubic-bezier()`로 바꾼다. `typography`의 `letterSpacing`은 CSS `font` shorthand에 들어갈 자리가 없어 경고와 함께 빠진다. `expand` 설정으로 복합 토큰을 칸마다 변수로 펼칠 수 있다.
- Primer, Material, Spectrum, Carbon은 focus ring의 색·두께·offset 중 일부를 토큰으로 둔다. motion(duration, easing)은 Primer, Material, Carbon이 토큰으로 둔다.

## 1. 이 저장소의 현재 경로

저장소 코드를 읽어 확인했다(`main` 7e13f9a 기준).

- 토큰 원본은 `packages/tokens/tokens/{Primitive/default,Semantic/light,Semantic/dark}.tokens.json` 세 파일이다. 지금 들어 있는 `$type`은 `color` 31개, `number` 9개뿐이다(`spacing`, `radius`).
- 토큰 내보내기 플러그인(`packages/figma-plugin/src/ui/App.sub/TokenExport.helper/to-figma-export.ts`)은 `figma.variables.getLocalVariablesAsync()`로 읽은 변수만 다룬다. `toExportType`이 `COLOR → "color"`, `FLOAT → "number"`만 바꾸고, 다른 `resolvedType`이면 `"… 변수는 내보내지 않는다. 색과 숫자만 쓴다"` 오류를 던진다. Text Style이나 Effect Style은 읽지 않는다(`packages/figma-plugin/src/main.ts`의 `readVariablesSnapshot`).
- 검증 규칙 `number-category`(`packages/figma-export/src/parse-figma-tokens.helper/check-number-category.ts`)는 `number`를 경로 첫 칸이 `spacing`이나 `radius`일 때만 허용한다. 빌드(`packages/tokens/scripts/build.helper/build-tokens.helper.ts`의 `toStyleDictionaryToken`)가 `number`를 `{ value, unit: "px" }` dimension으로 바꾸기 때문이다.
- 빌드는 Style Dictionary `5.8.0`(`packages/tokens/package.json`)의 `transformGroup: "css"`를 쓰고, 공개 토큰 목록의 `type`은 `"color" | "dimension"`만 허용한다(`build-tokens.ts`의 `isPublicTokenType`).
- 그래서 지금 경로에서는 타이포그래피·그림자·motion 토큰이 Figma에 있어도 플러그인 단계에서 막히거나(STRING, TIMING, EASING 변수), 검증 단계에서 막히거나(`spacing`/`radius`가 아닌 FLOAT), 아예 읽히지 않는다(Style).

## 2. Figma에서의 표현

### 2.1 변수 타입

- Plugin API의 `VariableResolvedDataType`은 `"BOOLEAN" | "COLOR" | "EASING" | "FLOAT" | "STRING" | "TIMING"`이다. [VariableResolvedDataType](https://developers.figma.com/docs/plugins/api/VariableResolvedDataType/)
- `EASING`, `TIMING`은 Plugin API Version 1, Update 133(2026-08-05)에서 만들고 고칠 수 있게 되었다. "Easing variables use MotionEasing values, and timing variables use numbers representing seconds." [Update 133](https://developers.figma.com/docs/plugins/updates/2026/08/05/version-1-update-133/)
- `VariableValue`는 `string | number | boolean | RGB | RGBA | MotionEasing | VariableAlias | VariableComposedColor`이다. "Number values are used by both "FLOAT" and "TIMING" variables; timing values represent seconds." [VariableValue](https://developers.figma.com/docs/plugins/api/VariableValue/)
- Help Center는 Timing을 "Duration in milliseconds"로 적는다. Plugin API는 초, Help Center는 밀리초로, 단위 표기가 서로 다르다(UI 표시 단위와 API 저장 단위가 다른 것인지는 미확인). [Overview of variables, collections, and modes](https://help.figma.com/hc/en-us/articles/14506821864087-Overview-of-variables-collections-and-modes)
- `MotionEasing.type`은 `EASE_IN`, `EASE_OUT`, `EASE_IN_AND_OUT`, `LINEAR`, `EASE_IN_BACK`, `EASE_OUT_BACK`, `EASE_IN_AND_OUT_BACK`, `CUSTOM_CUBIC_BEZIER`, `GENTLE`, `QUICK`, `BOUNCY`, `SLOW`, `CUSTOM_SPRING`, `HOLD`이고, `easingFunctionCubicBezier?`, `easingFunctionSpring?`(`{ bounce }`, 0–1)를 가진다. Motion API는 "available in Beta. This API is subject to change."다. [Motion](https://developers.figma.com/docs/plugins/api/Motion/)
- Help Center 기준 Timing 변수는 Figma Motion 프리셋 애니메이션의 delay와 duration에, Easing 변수는 애니메이션 프리셋과 keyframe에 적용한다. 프로토타입 transition에 쓸 수 있는지는 적혀 있지 않다(미확인).
- 복합 값을 담는 변수 타입은 없다. Help Center: "A style is great for creating a composite of values." [Overview](https://help.figma.com/hc/en-us/articles/14506821864087-Overview-of-variables-collections-and-modes)

### 2.2 타이포그래피

- 텍스트 노드와 Text Style에서 변수에 바인딩할 수 있는 칸(`VariableBindableTextField`)은 `fontFamily`, `fontSize`, `fontStyle`, `fontWeight`, `letterSpacing`, `lineHeight`, `paragraphSpacing`, `paragraphIndent`다. [VariableBindableTextField](https://developers.figma.com/docs/plugins/api/VariableBindableTextField/)
- `TextStyle`은 `boundVariables?: { [field in VariableBindableTextField]?: VariableAlias }`와 `setBoundVariable(field, variable)`을 가진다. [TextStyle](https://developers.figma.com/docs/plugins/api/TextStyle/)
- Help Center의 타입별 적용 대상:
  - Number: font size, line height, letter spacing("interpreted as Px, not %"), font weight("numbers only, e.g. 400, 700"), paragraph spacing. Text Style 안에 넣을 수 있다.
  - String: font family, font style과 weight("name only, e.g. regular, bold, black italic").
  - line height 변수의 단위(px인지 %인지)는 적혀 있지 않다(미확인).
- 변수 scope 중 타이포그래피용은 FLOAT의 `FONT_WEIGHT`, `FONT_SIZE`, `LINE_HEIGHT`, `LETTER_SPACING`, `PARAGRAPH_SPACING`, `PARAGRAPH_INDENT`와 STRING의 `FONT_FAMILY`, `FONT_STYLE`이다. [VariableScope](https://developers.figma.com/docs/plugins/api/VariableScope/)
- Plugin API의 `LineHeight`는 `{ value, unit: "PIXELS" | "PERCENT" } | { unit: "AUTO" }`다. [LineHeight](https://developers.figma.com/docs/plugins/api/LineHeight/) DTCG의 `lineHeight`는 단위 없는 배수(number)다(아래 4.1). Figma의 PERCENT를 DTCG number로 옮기려면 100으로 나누는 변환이 필요하다(계산상 사실, Figma 쪽 동작은 미확인).

### 2.3 그림자(Effect)

- 그림자 effect에서 바인딩할 수 있는 칸은 `radius`(blur), `color`, `spread`, `offsetX`, `offsetY`이고, blur effect는 `radius`만이다. [VariableBindableEffectField](https://developers.figma.com/docs/plugins/api/VariableBindableEffectField/)
- 바인딩은 `figma.variables.setBoundVariableForEffect(effect, field, variable)`로 새 Effect를 받아 다시 넣는 방식이다. [figma.variables](https://developers.figma.com/docs/plugins/api/figma-variables/)
- `DropShadowEffect`는 `color`, `offset`, `radius`, `spread?`, `visible`, `blendMode`, `showShadowBehindNode?`, `boundVariables?`를 가지고, `InnerShadowEffect`는 `showShadowBehindNode`가 없는 같은 모양이다. [Effect](https://developers.figma.com/docs/plugins/api/Effect/)
- 관련 scope는 FLOAT `EFFECT_FLOAT`, COLOR `EFFECT_COLOR`다. [VariableScope](https://developers.figma.com/docs/plugins/api/VariableScope/)
- Effect Style에 변수를 바인딩할 수 있는지 Help Center는 직접 적지 않는다. Plugin API의 `EffectStyle.effects`에 `setBoundVariableForEffect`로 만든 Effect를 넣을 수 있는지는 확인하지 않았다(미확인).
- 그림자 여러 겹은 Effect Style 하나에 effect 배열로 담긴다. 변수 하나로는 담을 수 없다.

### 2.4 focus ring

- Figma에는 focus ring 전용 개념이 없다. 표현 수단은 stroke(색, 두께), 또는 spread를 준 drop shadow effect다. 두께는 FLOAT `STROKE_FLOAT` 또는 `EFFECT_FLOAT`, 색은 COLOR `STROKE_COLOR` 또는 `EFFECT_COLOR` scope의 변수로 바인딩할 수 있다. [VariableScope](https://developers.figma.com/docs/plugins/api/VariableScope/)
- CSS의 `outline-offset`에 해당하는 Figma 속성은 없다. Primer는 Figma용 확장에서 offset 토큰에 `borderWidth`, `effectFloat` scope를 준다(아래 5.1).

### 2.5 Style을 읽는 Plugin API

- `figma.getLocalTextStylesAsync(): Promise<TextStyle[]>`, `figma.getLocalEffectStylesAsync(): Promise<EffectStyle[]>`가 있다. [figma](https://developers.figma.com/docs/plugins/api/figma/) 지금 플러그인은 이 둘을 부르지 않는다.

## 3. Figma 기본 DTCG export

출처는 Help Center [Modes for variables](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables)와 이 저장소가 2026-11에 직접 뜬 export(`docs/architecture.md`)다.

- export는 variable mode 단위다. mode 하나는 "Export mode", collection의 모든 mode는 "Export modes"로 내보낸다. Style을 내보내는 메뉴는 이 문서에 없다.
- Help Center가 자세히 적는 것은 import 규칙이다(DTCG → Figma):
  - `color` → Color (sRGB, HSL)
  - `dimension` → Number, 단위는 `px`만
  - `fontFamily` → String, 이름 하나만. 배열은 받지 않는다
  - `duration` → Number, 단위는 `s`만
  - `number` → Number, `$extensions`에 `com.figma.type: "boolean"`이 있으면 Boolean
  - `string` → String ("not an officially defined DTCG token type, but is accepted on import")
- import 목록에 `typography`, `shadow`, `cubicBezier`, `fontWeight`, `transition`이 없다. duration이 Number로 들어간다고 적혀 있어 TIMING 변수가 되는지는 미확인이다.
- export 방향에서 FLOAT가 단위 없는 `number`로, COLOR가 `{colorSpace, components, alpha, hex}`로 나오는 것은 이 저장소가 직접 확인했다(`docs/architecture.md`, ADR-0006).
- export에서 STRING, BOOLEAN, TIMING, EASING 변수가 어떤 `$type`과 `$value`로 나오는지는 Help Center에 없고 직접 확인하지도 않았다(미확인). 같은 이름 규칙의 import가 `string`, `com.figma.type: "boolean"`, `duration`(s)을 받는다는 사실만 있다. 확인하려면 테스트용 Figma 파일에 타입별 변수를 하나씩 만들어 "Export modes"를 실행해 보면 된다.
- Text Style, Effect Style이 기본 export에 포함되는지도 Help Center에 없다(미확인). export가 variable collection의 우클릭 메뉴에서만 시작되므로 Style은 경로 밖에 있다.

## 4. DTCG 2025.10의 해당 타입

출처는 [DTCG Format 2025.10](https://www.designtokens.org/tr/2025.10/format/)이다.

### 4.1 정의

- `dimension`: `{ value, unit }`, unit은 `"px"`나 `"rem"`만.
- `duration`: `{ value, unit }`, unit은 `"ms"`나 `"s"`.
- `cubicBezier`: `[P1x, P1y, P2x, P2y]`. x는 [0, 1], y는 실수 전체.
- `fontFamily`: 문자열 하나나 문자열 배열(선호 순).
- `fontWeight`: [1, 1000]의 숫자나 정해진 문자열 별칭(`"thin"`, `"normal"`, `"bold"`, `"extra-black"` 등). 대소문자를 구분하고 목록 밖의 값은 거부해야 한다.
- `typography`: `fontFamily`, `fontSize`, `fontWeight`, `letterSpacing`, `lineHeight` 다섯 칸이 모두 필수다. `lineHeight`는 number(또는 number 토큰 참조)이고 "SHOULD be interpreted as a multiplier of the fontSize". dimension으로 바꿀지는 DTCG 이슈 102에서 열려 있다.
- `shadow`: 객체 하나나 객체·참조의 배열. 각 객체는 `color`, `offsetX`, `offsetY`, `blur`, `spread`가 필수이고 `inset`(boolean, 기본 false)은 선택이다.
- `transition`: `duration`, `delay`, `timingFunction`(cubicBezier) 세 칸이 필수다.
- `border`: `color`, `width`, `style`(strokeStyle).

### 4.2 Figma와의 차이(정의를 나란히 놓은 것)

| 항목 | Figma | DTCG 2025.10 |
| --- | --- | --- |
| 복합 타이포그래피 | Text Style(변수 아님) | `typography` 토큰 |
| 복합 그림자 | Effect Style(변수 아님) | `shadow` 토큰(배열 가능) |
| font family | STRING, 이름 하나 | 문자열이나 배열 |
| font weight | FLOAT(400) 또는 STRING(스타일 이름 `bold`) | number나 정해진 별칭 |
| line height | `PIXELS`/`PERCENT`/`AUTO` | 단위 없는 배수 |
| letter spacing 변수 | px로 해석 | dimension(px, rem) |
| duration | TIMING(API는 초) | `duration`(ms, s) |
| easing | EASING(`MotionEasing`, 프리셋·cubic bezier·spring) | `cubicBezier`만 |

## 5. Style Dictionary 5.8.0에서 CSS 변수로 바꾸는 방법

출처는 npm `style-dictionary@5.8.0`의 소스(GitHub 태그 [v5.8.0](https://github.com/style-dictionary/style-dictionary/tree/v5.8.0))의 [`lib/common/transforms.js`](https://github.com/style-dictionary/style-dictionary/blob/v5.8.0/lib/common/transforms.js), [`lib/common/transformGroups.js`](https://github.com/style-dictionary/style-dictionary/blob/v5.8.0/lib/common/transformGroups.js), [`lib/utils/expandObjectTokens.js`](https://github.com/style-dictionary/style-dictionary/blob/v5.8.0/lib/utils/expandObjectTokens.js), [`lib/common/transform-utils/duration.js`](https://github.com/style-dictionary/style-dictionary/blob/v5.8.0/lib/common/transform-utils/duration.js)와, 저장소 밖 임시 폴더에서 5.8.0으로 직접 돌린 빌드다.

### 5.1 `css` transformGroup

`attribute/cti`, `name/kebab`, `time/seconds`, `html/icon`, `size/rem`, `color/css`, `asset/url`, `fontFamily/css`, `cubicBezier/css`, 그리고 객체 값용 `strokeStyle/css/shorthand`, `border/css/shorthand`, `typography/css/shorthand`, `transition/css/shorthand`, `shadow/css/shorthand` 순이다. 객체 값 transform은 모두 `transitive: true`라 참조를 푼 뒤에 다시 돈다.

| `$type` | transform | 직접 빌드한 출력 |
| --- | --- | --- |
| `fontFamily` (배열) | `fontFamily/css` | `'Pretendard Variable', system-ui, sans-serif` (공백 있는 이름에 따옴표) |
| `fontWeight` | 없음 | `700`은 `700`, `"semi-bold"`는 `semi-bold` 그대로(CSS에서 유효하지 않은 값) |
| `duration` `{150, ms}` | `time/seconds` | `0.15s` (단위 없는 값은 ms로 본다) |
| `cubicBezier` | `cubicBezier/css` | `cubic-bezier(0.2, 0, 0, 1)` |
| `typography` | `typography/css/shorthand` | `700 16px/1.5 'Pretendard Variable', system-ui, sans-serif` |
| `shadow` (배열, 한 겹은 `inset`) | `shadow/css/shorthand` | `0px 4px 8px -2px rgb(0% 0% 0% / 0.1), inset 0px 1px 2px 0px rgb(0% 0% 0% / 0.06)` |
| `transition` | `transition/css/shorthand` | `0.15s cubic-bezier(0.2, 0, 0, 1) 0ms` |
| `border` | `border/css/shorthand` | `2px solid rgb(0% 40% 100%)` |

- `typography/css/shorthand`는 CSS `font` shorthand의 칸(`fontStyle`, `fontVariant`, `fontWeight`, `fontWidth`, `fontSize`, `lineHeight`, `fontFamily`)만 쓴다. 그 밖의 칸은 "Unknown CSS Font Shorthand properties found … letterSpacing for token at text.body" 경고를 내고 출력에서 빠진다. DTCG가 필수로 두는 `letterSpacing`이 여기에 해당한다. `fontFamily`가 없으면 `sans-serif`, `fontSize`가 없으면 `basePxFontSize`(기본 16)px를 넣는다.
- `transition`에서 `duration`이 참조면 `time/seconds`를 거쳐 `0.15s`, 값으로 적은 `delay`는 `normalizeDurationProp`을 거쳐 `0ms`로, 한 값 안에서 단위가 섞여 나온다.
- 그림자 안의 색은 shorthand 함수가 직접 문자열로 만들어 `rgb(0% 0% 0% / 0.1)` 꼴이고, `color/css`가 단독 색 토큰에 내는 `rgba(0, 0, 0, 0.1)` 꼴과 다르다.
- `outputReferences: true`면 복합 토큰 안의 참조가 `var()`로 나온다. 예: `--x-text-body: var(--x-font-weight-bold) var(--x-font-size-md)/1.5 var(--x-font-family-sans);`, `--x-motion-t: var(--x-motion-duration-fast) var(--x-motion-easing-standard) 0ms;`.

### 5.2 `expand`

- 설정(전역 또는 플랫폼)의 `expand`는 객체 값 토큰을 칸마다 토큰으로 펼친다. `true`, 함수, `{ include: [...] }`, `{ exclude: [...] }`, `typesMap`을 받는다(`expandObjectTokens.js`의 `shouldExpand`).
- 칸의 타입은 `DTCGTypesMap`이 정한다: `typography`의 `fontSize`·`letterSpacing`은 `dimension`, `lineHeight`는 `number`, `shadow`의 `offsetX`·`offsetY`·`blur`·`spread`는 `dimension`, `transition`의 `delay`는 `duration`, `timingFunction`은 `cubicBezier`, `border`의 `width`는 `dimension`, `style`은 `strokeStyle`.
- `expand: { include: ["typography", "shadow"] }`로 직접 빌드한 출력:
  - `--x-text-body-font-family`, `--x-text-body-font-size: 16px`, `--x-text-body-font-weight: 700`, `--x-text-body-letter-spacing: -0.2px`, `--x-text-body-line-height: 1.5`. `letterSpacing`이 빠지지 않는다.
  - 그림자 배열은 `--x-shadow-md-1-color: rgba(0, 0, 0, 0.1)`, `--x-shadow-md-1-offset-x: 0px`, …, `--x-shadow-md-2-inset: true`처럼 겹마다 1, 2 번호가 붙는다. `box-shadow` 값 하나로 합친 변수는 나오지 않는다.
- `expand: true`로 직접 빌드하면 DTCG 2025.10의 객체 값인 `dimension`(`{value, unit}`)과 `color`(`{colorSpace, components, alpha}`)까지 펼쳐져 `--x-font-size-md-value: 16`, `--x-font-size-md-unit: px`, `--x-shadow-md-1-color-components: 0,0,0`처럼 나온다. `shouldExpand`가 `true`면 타입을 보지 않기 때문이다.

### 5.3 이 저장소 빌드와 맞닿는 지점(코드에서 읽은 사실)

- `formattedVariables`와 `css/variables`는 transform이 만든 문자열을 그대로 쓰므로 위 출력이 그대로 CSS 변수가 된다.
- `toPublicTokens`는 `color`, `dimension`이 아닌 `$type`을 만나면 오류를 던진다. `typography`, `shadow`, `duration`, `cubicBezier`, `fontFamily`, `fontWeight`는 지금 공개 토큰 목록에 들어갈 수 없다.
- 플러그인이 만드는 파일은 Figma 기본 export와 같아야 한다(ADR-0006). 기본 export가 Style을 내지 않는다면(3절, 미확인) Style을 DTCG `typography`·`shadow`로 옮기는 일은 기본 export를 테스트 기준으로 쓰는 범위 밖이다.

## 6. focus ring과 motion을 토큰으로 두는 공개 디자인 시스템

### 6.1 Primer (`primer/primitives` 11.10.0, [47736486](https://github.com/primer/primitives/tree/47736486bf67b2a14ba1ada61fa0f57af29bb875))

- 토큰 원본이 DTCG(`$value`, `$type`) JSON5다.
- focus ring: [`src/tokens/component/focus.json5`](https://github.com/primer/primitives/blob/47736486bf67b2a14ba1ada61fa0f57af29bb875/src/tokens/component/focus.json5)
  - `focus.outline`: `$type: "border"`, `{ color: "{focus.outline-color}", style: "solid", width: "{focus.outline-width}" }`
  - `focus.outline-color`: `{borderColor.accent.emphasis}`
  - `focus.outline-width`: `{value: 2, unit: "px"}`
  - `focus.outline-offset`: `{value: -2, unit: "px"}` ("Negative value creates an inset outline")
  - Figma용 확장 `org.primer.figma`에 `collection`, `scopes`(`borderColor`, `effectColor` / `borderWidth`, `effectFloat`)를 적는다. Primer는 코드의 토큰으로 Figma 변수를 만드는 스크립트(`scripts/buildFigma.ts`)를 가진다. 방향이 이 저장소(Figma → 코드)와 반대다.
- motion:
  - [`src/tokens/base/motion/timing.json5`](https://github.com/primer/primitives/blob/47736486bf67b2a14ba1ada61fa0f57af29bb875/src/tokens/base/motion/timing.json5): `base.duration.{0,50,100,200,300,400,…}`, `$type: "duration"`, `{value, unit: "ms"}`
  - [`src/tokens/base/motion/easing.json5`](https://github.com/primer/primitives/blob/47736486bf67b2a14ba1ada61fa0f57af29bb875/src/tokens/base/motion/easing.json5): `base.easing.{linear, ease, easeIn, easeOut, …}`, `$type: "cubicBezier"`
  - [`src/tokens/functional/motion/motion.json5`](https://github.com/primer/primitives/blob/47736486bf67b2a14ba1ada61fa0f57af29bb875/src/tokens/functional/motion/motion.json5): `motion.duration.{micro, short, medium, long}` → base duration 참조, `motion.easing.{hover, enter, …}` → base easing 참조. `micro`의 설명은 "Fast micro-interactions like hover, focus ring, and color shifts."

### 6.2 Material Design 3 (`material-components/material-web`, [875a8b6b](https://github.com/material-components/material-web/tree/875a8b6b8827de2efdd51fc0c387c90b9954404a))

- 생성된 Sass 토큰이다(DTCG 아님).
- focus ring: [`tokens/versions/latest/sass/_md-sys-state-focus-indicator.scss`](https://github.com/material-components/material-web/blob/875a8b6b8827de2efdd51fc0c387c90b9954404a/tokens/versions/latest/sass/_md-sys-state-focus-indicator.scss) — `$inner-offset: -3px`, `$outer-offset: 2px`, `$thickness: 3px`. 색은 컴포넌트 토큰에서 정한다(예: `_md-comp-button.scss`의 `$focus-indicator-color: md-sys-color.$secondary`).
- motion: [`_md-sys-motion.scss`](https://github.com/material-components/material-web/blob/875a8b6b8827de2efdd51fc0c387c90b9954404a/tokens/versions/latest/sass/_md-sys-motion.scss) — `$duration-short1: 50ms` … `$duration-extra-long4: 1000ms`, `$easing-standard: cubic-bezier(0.2, 0, 0, 1)` 등. spring 토큰은 `/* Type "custom_composite" is not supported. */ null`로 생성되어 Sass로 표현되지 않는다.

### 6.3 Adobe Spectrum (`adobe/spectrum-design-data`, `@adobe/spectrum-tokens` 15.9.1, [1277600a](https://github.com/adobe/spectrum-design-data/tree/1277600ad08b345e73113a4f51295d3d5e59fb4f))

- 자체 JSON 스키마(`$schema`, `value`, `uuid`)다(DTCG 아님).
- focus ring: [`packages/tokens/src/layout.json`](https://github.com/adobe/spectrum-design-data/blob/1277600ad08b345e73113a4f51295d3d5e59fb4f/packages/tokens/src/layout.json)의 `focus-indicator-thickness: 2px`(`focus-indicator-gap: 2px`는 deprecated), [`color-aliases.json`](https://github.com/adobe/spectrum-design-data/blob/1277600ad08b345e73113a4f51295d3d5e59fb4f/packages/tokens/src/color-aliases.json)의 `focus-indicator-color: {blue-800}`, `static-black-focus-indicator-color`, `static-white-focus-indicator-color`.
- motion: `packages/tokens/src`에서 duration·easing 토큰을 찾지 못했다(GitHub 코드 검색 범위, 미확인).

### 6.4 IBM Carbon (`carbon-design-system/carbon`, [d82ff7d2](https://github.com/carbon-design-system/carbon/tree/d82ff7d22a90bb3c306db441879cbb28efbe9897))

- motion: [`packages/motion/tokens/motion.tokens.json`](https://github.com/carbon-design-system/carbon/blob/d82ff7d22a90bb3c306db441879cbb28efbe9897/packages/motion/tokens/motion.tokens.json)이 `$schema: https://www.designtokens.org/schemas/2025.10/format.json`인 DTCG 파일이다. `duration.fast.01: {70, ms}` … `duration.slow.02: {700, ms}`, `easing.standard.productive: [0.2, 0, 0.38, 0.9]`(`cubicBezier`) 등. productive/expressive 두 모드를 easing 경로에 둔다.
- focus ring: [`packages/themes/tokens/themes/white/theme.tokens.json`](https://github.com/carbon-design-system/carbon/blob/d82ff7d22a90bb3c306db441879cbb28efbe9897/packages/themes/tokens/themes/white/theme.tokens.json)(DTCG 2025.10)에 색 토큰 `focus: {blue.60}`, `focus-inset: {white}`, `focus-inverse: {white}`만 있다. 두께 토큰은 이 파일에서 찾지 못했다.
- `packages/themes`는 `style-dictionary: ^5.5.0`으로 빌드한다(`packages/themes/package.json`).

## 출처

- Figma Plugin API: [VariableResolvedDataType](https://developers.figma.com/docs/plugins/api/VariableResolvedDataType/), [VariableValue](https://developers.figma.com/docs/plugins/api/VariableValue/), [VariableScope](https://developers.figma.com/docs/plugins/api/VariableScope/), [VariableBindableTextField](https://developers.figma.com/docs/plugins/api/VariableBindableTextField/), [VariableBindableEffectField](https://developers.figma.com/docs/plugins/api/VariableBindableEffectField/), [TextStyle](https://developers.figma.com/docs/plugins/api/TextStyle/), [Effect](https://developers.figma.com/docs/plugins/api/Effect/), [LineHeight](https://developers.figma.com/docs/plugins/api/LineHeight/), [figma.variables](https://developers.figma.com/docs/plugins/api/figma-variables/), [figma](https://developers.figma.com/docs/plugins/api/figma/), [Motion](https://developers.figma.com/docs/plugins/api/Motion/), [Version 1, Update 133](https://developers.figma.com/docs/plugins/updates/2026/08/05/version-1-update-133/)
- Figma Help Center: [Overview of variables, collections, and modes](https://help.figma.com/hc/en-us/articles/14506821864087-Overview-of-variables-collections-and-modes), [Modes for variables](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables)
- DTCG: [Format 2025.10](https://www.designtokens.org/tr/2025.10/format/)
- Style Dictionary: [v5.8.0 소스](https://github.com/style-dictionary/style-dictionary/tree/v5.8.0)
- 공개 디자인 시스템: 6절의 커밋 고정 링크
