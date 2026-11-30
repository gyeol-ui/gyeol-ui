# @gyeol-ui/tokens

gyeol-ui의 Design Token 패키지입니다.

> 🚧 토큰은 Figma 라이브러리에서 내보낸 것이고, 값과 이름은 Figma에서 바뀔 수 있습니다. 지금은 Primitive Token(색, 간격, 모서리)과 Semantic Token만 있습니다.

## 설치

```sh
npm install @gyeol-ui/tokens
```

Tailwind CSS v4를 쓰면 이 패키지 대신 [`@gyeol-ui/tailwind`](https://www.npmjs.com/package/@gyeol-ui/tailwind)를 설치합니다. 이 패키지가 함께 설치됩니다. TS 상수를 직접 import하면 이 패키지도 설치합니다.

## 사용법

### CSS 변수

CSS 파일 하나를 import하면 `:root`에 CSS 변수가 정의됩니다.

```ts
import "@gyeol-ui/tokens/tokens.css";
```

```css
.card {
  padding: var(--gyeol-spacing-4);
  border-radius: var(--gyeol-radius-md);
  background: var(--gyeol-bg-surface);
  color: var(--gyeol-fg-default);
}
```

변수 이름은 `--gyeol-` 뒤에 토큰 경로를 `-`로 이은 것입니다(`spacing.4` → `--gyeol-spacing-4`).

| 범주 | 변수 | 공개 API |
|---|---|---|
| Semantic 색 | `--gyeol-bg-surface`, `--gyeol-bg-subtle`, `--gyeol-fg-default`, `--gyeol-fg-muted`, `--gyeol-border-default`, `--gyeol-bg-accent`, `--gyeol-fg-on-accent`, `--gyeol-ring-offset`, `--gyeol-alpha-90` | 예 |
| 간격 | `--gyeol-spacing-{1, 2, 3, 4, 6, 8}` (4px의 배수, `spacing-4` = 16px) | 예 |
| 모서리 | `--gyeol-radius-{sm, md, full}` | 예 |
| 색 | `--gyeol-color-*` | 아니요 |

`--gyeol-color-*`는 Primitive 색이라 출력은 되지만 공개 API가 아닙니다. 색에는 Semantic 변수를 쓰세요. Semantic 변수의 값은 `var(--gyeol-color-gray-900)`처럼 Primitive나 다른 Semantic 변수를 가리킵니다.

Composed Color(다른 색 토큰을 가리키면서 투명도를 따로 건 색)인 Semantic 변수는 가리키는 변수를 `color-mix()`로 투명하게 섞습니다. 가리키는 변수의 색이 Color Scheme에 따라 바뀌면 함께 바뀝니다.

```css
--gyeol-alpha-90: color-mix(in srgb, var(--gyeol-bg-surface) 90%, transparent);
```

`alpha` 그룹은 `bg-surface`의 투명도 단계이고, 숫자는 불투명도입니다(`alpha-90` = `bg-surface`의 90%). `color-mix()`는 iOS Safari 16.2, Android WebView 111부터 쓸 수 있습니다.

### Color Scheme 고르기

Semantic 색은 Color Scheme(light/dark)에 따라 바뀝니다. 아무것도 하지 않으면 OS나 웹뷰의 설정(`prefers-color-scheme`)을 따릅니다. 웹뷰에서는 네이티브 앱의 light/dark 설정이 여기에 반영됩니다.

사이트 안에서 직접 고르려면 `<html>`에 `data-color-scheme` 속성을 붙입니다. 속성이 있으면 OS 설정보다 속성을 따릅니다.

```html
<html data-color-scheme="dark">  <!-- 항상 dark -->
<html data-color-scheme="light"> <!-- 항상 light -->
<html>                           <!-- OS 설정을 따른다 -->
```

| 조건 | 적용되는 블록 |
|---|---|
| 기본 | `:root` (light) |
| OS 설정이 dark이고 `data-color-scheme="light"`가 아님 | `@media (prefers-color-scheme: dark) { :root:not([data-color-scheme="light"]) }` (dark) |
| `data-color-scheme="dark"` | `:root[data-color-scheme="dark"]` (dark) |

`data-color-scheme`은 `<html>`에서만 동작합니다. 페이지 일부(`<section>` 등)에 붙이면 아무 효과가 없고, 그 요소는 `<html>`의 Color Scheme을 그대로 따릅니다. 페이지 안에서 영역마다 Color Scheme을 다르게 하는 것은 지원하지 않습니다.

블록마다 CSS `color-scheme` 속성도 함께 정의하므로 스크롤바와 폼 컨트롤 같은 브라우저 기본 UI도 같은 Color Scheme을 따릅니다.

> **Android 웹뷰(targetSdk 32 이하)**: 이 웹뷰는 페이지에 아래 meta 태그가 없으면 `prefers-color-scheme: dark`를 무시할 수 있습니다. 앱의 targetSdk가 32 이하라면 `<head>`에 넣으세요.
>
> ```html
> <meta name="color-scheme" content="light dark">
> ```

### TS

ESM만 제공합니다. `tokens`와 `values`를 내보냅니다. 키는 토큰 경로의 이름 칸을 camelCase로 바꾼 것이고(`bg-surface` → `bgSurface`), 그룹은 중첩 객체입니다(`alpha.90` → `alpha[90]`).

#### `tokens`: CSS 변수 참조

CSS 변수를 가리키는 `var()` 문자열입니다. 인라인 스타일처럼 TS에서 CSS 값을 쓸 때 이름을 틀리지 않게 해 줍니다. 값은 CSS 변수이므로 `tokens.css`를 함께 import해야 하고, Color Scheme이 바뀌면 CSS처럼 따라 바뀝니다.

```tsx
import "@gyeol-ui/tokens/tokens.css";
import { tokens } from "@gyeol-ui/tokens";

tokens.bgSurface; // "var(--gyeol-bg-surface)"
tokens.alpha[90]; // "var(--gyeol-alpha-90)"
tokens.spacing[4]; // "var(--gyeol-spacing-4)"
tokens.radius.md; // "var(--gyeol-radius-md)"

<div style={{ background: tokens.bgSurface, padding: tokens.spacing[4] }} />;
```

범위는 CSS의 공개 API와 같습니다: Semantic 색, `spacing`, `radius`. Primitive 색은 들어 있지 않습니다. 값은 리터럴 타입이라 `typeof tokens.bgSurface`는 `"var(--gyeol-bg-surface)"`입니다.

#### `values`: Color Scheme별 실제 색

CSS 밖에서 실제 색이 필요할 때 씁니다. 예를 들어 웹뷰에서 네이티브 앱의 상태바 색을 브리지로 넘길 때입니다. Semantic 색만 들어 있고, 값은 hex(`#rrggbb`)이거나, 투명도가 있으면 `rgba()`입니다.

```ts
import { values } from "@gyeol-ui/tokens";

const colorScheme = matchMedia("(prefers-color-scheme: dark)").matches
  ? "dark"
  : "light";

values[colorScheme].bgSurface; // light: "#ffffff", dark: "#09090b"
values.dark.alpha[90]; // "rgba(9, 9, 11, 0.9)"
```

Composed Color의 값은 토큰 원본의 `$value`에 Figma가 적은 계산된 색입니다(아래 "토큰 원본" 참고). `values`는 빌드할 때 정해진 문자열이라 Color Scheme이 바뀌어도 스스로 바뀌지 않습니다. 지금 Color Scheme에 맞는 쪽을 직접 고르세요.

### 공개 토큰 목록

`@gyeol-ui/tokens/tokens.json`은 어떤 토큰이 있는지 담은 목록입니다. 다른 패키지(예: Tailwind 테마)가 토큰 이름을 하드코딩하지 않고 이 목록으로 토큰을 알게 하려는 것입니다.

```ts
import publicTokens from "@gyeol-ui/tokens/tokens.json" with { type: "json" };
```

```json
[
  { "path": "bg-surface", "type": "color", "cssVariable": "--gyeol-bg-surface" },
  { "path": "alpha.90", "type": "color", "cssVariable": "--gyeol-alpha-90" },
  { "path": "spacing.4", "type": "dimension", "cssVariable": "--gyeol-spacing-4" }
]
```

| 필드 | 값 |
|---|---|
| `path` | DTCG 경로. 그룹은 `.`으로 잇습니다(`alpha.90`) |
| `type` | `color` 또는 `dimension` |
| `cssVariable` | `tokens.css`가 정의하는 CSS 변수 이름 |

범위는 공개 API와 같습니다: Semantic 색 전부(`alpha` 그룹 포함), `spacing`, `radius`. Primitive 색은 들어 있지 않습니다.

## 토큰 원본

토큰 원본은 [`tokens/`](./tokens/) 폴더에 있는 Figma 기본 DTCG export 파일 세 개입니다. Figma Variables collection의 mode 하나가 파일 하나이고(`<collection>/<mode>.tokens.json`), Figma가 내보낸 내용을 한 글자도 바꾸지 않고 둡니다. 그래서 Prettier도 이 폴더를 건드리지 않습니다. 형식을 이렇게 정한 이유는 [ADR-0006](../../docs/adr/0006-figma-native-dtcg-as-token-source.md)에 있습니다.

- `tokens/Primitive/default.tokens.json`: Primitive collection(mode `default`). 색, 간격, 모서리의 실제 값입니다.
- `tokens/Semantic/light.tokens.json`, `tokens/Semantic/dark.tokens.json`: Semantic collection의 light, dark mode. 두 파일에 같은 이름의 토큰이 있고, 모든 토큰이 alias이거나 Composed Color입니다.

토큰 JSON은 손으로 고치지 않습니다. Figma에서 고친 뒤 토큰 내보내기 플러그인이 연 PR이나, Figma Variables 창에서 collection을 우클릭해 "Export modes"로 받은 파일로 바꿉니다.

기본 export는 이 프로젝트의 출력과 표기가 다릅니다. 빌드는 Style Dictionary에 넘기기 전에 `com.figma.*` 확장을 읽어 아래처럼 바꿉니다.

| 기본 export | 빌드가 읽는 법 |
|---|---|
| 같은 collection 안의 alias: `"$value": "{bg-surface}"` | 그대로 참조입니다. CSS에는 `var(--gyeol-bg-surface)`로 나옵니다. |
| collection을 넘는 alias: `$value`에 계산한 색, `$extensions."com.figma.aliasData".targetVariableName`에 `color/gray/950` | `targetVariableName`의 `/`를 `.`으로 바꿔 참조(`{color.gray.950}`)를 복원합니다. |
| Composed Color: `$value`에 계산한 색(alpha 포함), `$extensions."com.figma.composedColor"`에 `colorArg`(alias)와 `opacityArg`(0–100) | CSS에는 `color-mix(in srgb, var(--gyeol-…) N%, transparent)`로 나옵니다. TS `values`에는 계산한 색이 `rgba()`로 나옵니다. 참조 대상은 Primitive와 Semantic 모두 됩니다. |
| 간격과 모서리: 단위 없는 `"$type": "number"` | 범주(경로의 첫 칸)가 `spacing`이나 `radius`이므로 px dimension으로 바꿉니다. CSS에는 `16px`처럼 나옵니다. |
| 색: `{ "colorSpace": "srgb", "components": [0.980400025844574, …], "alpha": 1, "hex": "#FAFAFA" }` | Figma의 32비트 float 오차를 지우려고 components와 alpha를 소수점 4자리로 반올림합니다. CSS에는 hex로, alpha가 1보다 작으면 `rgba()`로 나옵니다. |

Composed Color는 Figma에서 이렇게 나옵니다(`dark`의 `alpha.90`, 일부 속성 생략).

```json
"90": {
  "$type": "color",
  "$value": { "colorSpace": "srgb", "components": [0.0353, 0.0353, 0.0431], "alpha": 0.9 },
  "$extensions": {
    "com.figma.composedColor": {
      "colorArg": { "type": "alias", "alias": { "targetVariableName": "bg-surface" } },
      "opacityArg": { "type": "number", "value": 90 }
    }
  }
}
```

투명도 자리에 변수를 건 Composed Color(`opacityArg.type`이 `alias`)는 지원하지 않습니다.

`com.figma.variableId`와 `com.figma.scopes`는 빌드에 쓰지 않습니다. Figma에서 변수를 지우고 다시 만들면 값이 같아도 `variableId`가 바뀌어 JSON diff가 생깁니다.

### 토큰 JSON이 지켜야 할 규칙

빌드는 CSS를 만들기 전에 토큰 JSON을 검사하고, 규칙을 하나라도 어기면 실패합니다. 첫 위반에서 멈추지 않고 모든 위반을 한 번에 알립니다. 줄마다 파일, 토큰 경로, 어긴 규칙의 이름, 설명이 나옵니다. 플러그인과 동기화 workflow도 같은 규칙으로 검사합니다.

```text
TokenValidationError: 토큰 JSON이 규칙을 2곳에서 어겼다.
  Primitive/default.tokens.json color.ink [primitive-real-value] Primitive는 실제 값만 둔다. alias(color.black)를 쓸 수 없다
  Semantic/dark.tokens.json fg-muted [semantic-names-match] Semantic/light.tokens.json에 있는 Semantic이 이 파일에 없다
```

| 규칙 이름 | 규칙 |
|---|---|
| `token-input` | 동기화 workflow가 받은 dispatch input은 base64로 바꾼 gzip이고, 압축을 풀면 파일 경로 → 파일 내용(문자열) JSON 객체입니다. `decodeFigmaTokenFiles`가 검사하고, 다른 규칙을 보기 전에 실패합니다. input 전체의 위반이라 파일과 토큰 경로 없이 나옵니다. |
| `token-files` | 토큰 폴더에는 정확히 `Primitive/default.tokens.json`, `Semantic/light.tokens.json`, `Semantic/dark.tokens.json` 세 파일만 둡니다. 다른 collection이나 mode의 파일이 있거나 하나라도 빠지면 다른 규칙을 보기 전에 실패합니다. 파일 자체의 위반이라 토큰 경로 없이 나옵니다. `.`으로 시작하는 파일(`.DS_Store` 등)은 보지 않습니다. |
| `token-json` | 세 파일은 모두 JSON이고 최상위가 객체입니다. 깨진 파일이 있으면 그런 파일을 모두 모아, 다른 규칙을 보기 전에 실패합니다. `token-files`처럼 토큰 경로 없이 나옵니다. |
| `primitive-real-value` | Primitive는 실제 값만 둡니다. alias(`{…}`나 `com.figma.aliasData`)와 Composed Color를 쓰지 않습니다. 색 값 자체의 `alpha`는 실제 값이므로 됩니다. |
| `semantic-alias` | Semantic은 모든 토큰이 Primitive나 같은 파일의 다른 Semantic을 가리키는 alias이거나 Composed Color입니다. Composed Color는 색 자리에 alias를, 투명도 자리에 숫자를 둡니다. |
| `semantic-color` | Semantic의 `$type`은 `color`만 됩니다. |
| `semantic-names-match` | `Semantic/light.tokens.json`과 `Semantic/dark.tokens.json`에 같은 이름의 토큰이 모두 있어야 합니다. 빠진 쪽 파일의 위반으로 나옵니다. |
| `semantic-role` | Semantic 이름(경로를 `-`로 이은 것)의 첫 조각은 Role(`bg`, `fg`, `border`, `ring-offset`) 중 하나입니다. 이름이 Role과 같거나(`ring-offset`) `Role-`로 시작해야 합니다(`bg-surface`, `fg-on-accent`). `background-muted`처럼 Role로 시작하는 다른 단어는 안 됩니다. `alpha` 그룹(`alpha.90`)만 예외입니다. Role은 색이 칠해지는 자리이고, Tailwind 테마는 Role에 따라 클래스를 정합니다. |
| `path-structure` | 경로는 최대 3단계입니다. Primitive는 `범주/(그룹)/이름`(2–3단계, 예: `spacing.4`, `color.gray.900`), Semantic은 `(그룹)/이름`(1–2단계, 예: `bg-surface`, `alpha.90`)입니다. Figma 변수 이름으로는 `color/gray/900`입니다. |
| `kebab-case` | 경로의 모든 이름 칸은 kebab-case(소문자, 숫자, `-`)입니다. |
| `css-name-unique` | 모든 토큰의 CSS 변수 이름이 서로 달라야 합니다. `bg/surface`와 `bg-surface`는 모두 `--gyeol-bg-surface`가 되어 겹칩니다. Semantic은 Primitive와도 겹치면 안 됩니다. |
| `color-srgb` | 색은 `srgb` 색 객체입니다. 다른 색 공간은 안 됩니다. alias와 Composed Color의 `$value`(계산한 색)도 검사합니다. Figma 파일의 color profile을 sRGB로 둡니다. |
| `number-category` | `number`는 범주가 `spacing`이나 `radius`일 때만 됩니다. 빌드가 이 범주를 보고 px를 붙입니다. |
| `reference-exists` | alias와 Composed Color가 가리키는 토큰이 있어야 합니다. 그룹은 토큰이 아니므로 가리킬 수 없고, Semantic은 다른 Color Scheme 파일의 Semantic을 가리킬 수 없습니다. |
| `reference-no-cycle` | 참조가 순환하면 안 됩니다(`fg-default` → `fg-muted` → `fg-default`). 순환에 든 토큰 중 파일에서 가장 앞의 토큰에서 나옵니다. |

입력이 잘못된 경우는 모두 `TokenValidationError`로 실패합니다. 토큰 폴더가 없을 때처럼 입력 내용이 아니라 실행 환경이 문제일 때만 일반 오류로 실패합니다.

### `@gyeol-ui/tokens/figma`

Figma 기본 export를 읽고 검사하고 비교하는 함수를 공개합니다. Style Dictionary 입력으로 바꾸는 함수는 tokens 빌드만 쓰므로 공개하지 않습니다. Node API에 의존하지 않아서 브라우저(Figma 플러그인)와 Node(동기화 workflow) 어디서나 씁니다. tokens 빌드도 같은 함수를 씁니다. gyeol-ui 저장소 안의 도구를 위한 것이라, 바깥에서 쓰는 것은 권하지 않습니다.

```ts
import {
  FIGMA_TOKEN_FILES,
  parseFigmaTokens,
  TokenValidationError,
} from "@gyeol-ui/tokens/figma";

try {
  // 키는 토큰 폴더 기준 경로, 값은 파일 내용(JSON 텍스트)이다
  parseFigmaTokens({
    [FIGMA_TOKEN_FILES.primitive]: primitiveText,
    [FIGMA_TOKEN_FILES.semantic.light]: lightText,
    [FIGMA_TOKEN_FILES.semantic.dark]: darkText,
  });
} catch (error) {
  if (error instanceof TokenValidationError) {
    error.violations; // [{ file, path, rule, detail }, …]
  }
}
```

| 이름 | 하는 일 |
|---|---|
| `parseFigmaTokens(files)` | 파일 묶음의 파일 구성과 위의 규칙을 모두 검사하고, 파일마다 JSON 객체를 돌려줍니다. 위반이 있으면 `TokenValidationError`를 던집니다. |
| `diffFigmaTokens({ before, after })` | 파일 묶음 두 개를 토큰 단위로 비교해 추가(`added`), 삭제(`removed`), 값 변경(`changed`)을 돌려줍니다. 아래 "토큰 비교"를 참고하세요. 두 묶음 모두 `parseFigmaTokens`로 검사하므로 위반이 있으면 `TokenValidationError`를 던집니다. |
| `encodeFigmaTokenFiles(files)` | 파일 묶음을 JSON 객체 하나로 쓰고 gzip으로 압축해 base64 문자열로 바꿉니다(`Promise<string>`). 토큰 내보내기 플러그인이 `figma-sync` workflow의 dispatch input으로 보냅니다. |
| `decodeFigmaTokenFiles(input)` | `encodeFigmaTokenFiles`가 만든 문자열을 파일 묶음으로 되돌립니다(`Promise<FigmaTokenFiles>`). 파일 구성과 내용은 검사하지 않으므로 돌려받은 묶음을 `parseFigmaTokens`로 검사합니다. input이 깨졌으면 `token-input` 위반으로 `TokenValidationError`를 던집니다. 두 함수가 한 곳에 있어서 플러그인과 workflow가 같은 형식을 씁니다. |
| `FIGMA_TOKEN_FILES` | 세 파일의 토큰 폴더 기준 경로입니다. |
| `TokenValidationError` | 위반을 모두 `violations`에 담은 오류입니다. |

#### 토큰 비교

토큰 내보내기 플러그인의 미리보기와 동기화 PR 본문이 같은 비교 결과를 씁니다.

```ts
diffFigmaTokens({ before: mainFiles, after: exportedFiles });
// {
//   added: [{ collection: "Primitive", mode: "default", path: "spacing.10", value: { kind: "number", value: 40 } }],
//   removed: [],
//   changed: [{
//     collection: "Semantic", mode: "dark", path: "border-default",
//     before: { kind: "composed-color", target: "color.white", opacity: 10 },
//     after: { kind: "composed-color", target: "color.white", opacity: 20 },
//   }],
// }
```

- 토큰은 collection, mode, 토큰 경로(`.`로 이은 것)로 구분합니다. 이름을 바꾸면 삭제 하나와 추가 하나로 나옵니다.
- 값은 JSON 표기가 아니라 의미로 비교합니다. `com.figma.variableId`, `hex`, 32비트 float 오차만 다르면 변경이 아닙니다.

| `kind` | 비교하는 것 |
|---|---|
| `alias` | 참조 대상의 토큰 경로(`target`). 같은 collection 안의 참조와 collection을 넘는 참조를 구분하지 않습니다. |
| `composed-color` | Composed Color의 참조 대상(`target`)과 불투명도(`opacity`, 0–100). Figma가 계산한 색은 보지 않습니다. |
| `color` | 실제 색의 `components`와 `alpha`를 소수점 4자리로 반올림한 값. `alpha`가 없으면 1입니다. |
| `number` | 실제 숫자를 소수점 4자리로 반올림한 값. |
| `other` | 위에 해당하지 않는 실제 값의 `$value` 그대로. |

`kind`가 바뀌어도(예: alias에서 Composed Color로) 값 변경입니다. 결과는 파일 순서(Primitive, light, dark), 파일 안에서는 토큰이 나오는 순서입니다.

## 개발

저장소 루트에서 의존성을 설치한 뒤 이 폴더에서 실행합니다.

| 명령 | 하는 일 |
|---|---|
| `pnpm build` | Style Dictionary로 `generated/tokens.css`, `generated/index.ts`, `generated/tokens.json`을 만들고, tsdown으로 `generated/index.ts`와 `src/index.ts`에서 `dist/`에 ESM과 타입 선언을 만들며 `tokens.css`와 `tokens.json`을 복사한다 |
| `pnpm lint` | oxlint로 코드를 검사한다 |
| `pnpm test` | Vitest로 테스트를 실행한다 |
| `pnpm typecheck` | `tsc`로 타입을 검사한다. `src/`는 Node 타입 없이 한 번 더 검사한다 |

빌드 함수는 [`scripts/build-tokens.ts`](./scripts/build-tokens.ts)의 `buildTokens(토큰 폴더)`입니다. 토큰 폴더의 파일을 모두 읽어 [`src/`](./src/)의 `parseFigmaTokens`로 위의 규칙을 검사하고, [`scripts/build-tokens.helper.ts`](./scripts/build-tokens.helper.ts)의 `toStyleDictionaryTokens`로 바꾼 토큰을 Style Dictionary에 넘깁니다. 위반이 있으면 모든 위반을 담은 `TokenValidationError`를 던집니다. `src/`에서 Node API를 쓰면 `pnpm typecheck`가 실패합니다(`src/tsconfig.json`에 Node 타입이 없습니다). 검사 함수가 무엇을 받아 무엇을 돌려주는지는 각 파일 옆의 `*.test.ts`에서 볼 수 있습니다.

`buildTokens`는 파일을 쓰지 않고 CSS 텍스트, TS 소스, 공개 토큰 목록 JSON을 돌려주므로, 테스트는 [`fixtures/valid/`](./fixtures/valid/) 토큰 폴더로 이 함수를 부릅니다. `pnpm build`는 [`scripts/build.ts`](./scripts/build.ts)에서 이 함수를 실제 `tokens/` 폴더로 실행해 결과를 git에 넣지 않는 `generated/`에 씁니다. 이어서 tsdown이 `dist/`를 비우고 `generated/index.ts`와 `src/index.ts`를 패키지 진입점으로 빌드한 뒤 `generated/tokens.css`와 `generated/tokens.json`을 `dist/`로 복사합니다.

[`fixtures/figma-export/`](./fixtures/figma-export/)에는 2026-11에 같은 Figma 상태에서 뜬 두 가지가 있습니다. `snapshot.json`은 Plugin API로 읽은 collection과 variable이고, `Primitive/`와 `Semantic/`은 그 순간의 기본 export입니다. 토큰 내보내기 플러그인의 변환기는 앞의 것을 입력으로, 뒤의 것을 기대값으로 테스트합니다. Figma가 export 형식을 바꾸면 이 fixture를 다시 떠서 빌드와 변환기를 함께 고칩니다.
