# @gyeol-ui/figma-export

Figma에서 내보낸 파일 묶음(토큰 기본 export `Primitive/default`, `Semantic/light`, `Semantic/dark`와 아이콘 SVG)을 읽고, 검증하고, 비교하고, 인코딩하는 함수입니다. 배포하지 않는 private 패키지이고, 저장소 안의 tokens 빌드, icons 빌드, Figma 내보내기 플러그인(`packages/figma-plugin`), 동기화 workflow가 같은 함수를 씁니다. tokens에 두지 않고 따로 둔 이유는 [ADR-0008](../../docs/adr/0008-figma-export-private-package.md)에 있습니다.

토큰 JSON이 지켜야 할 규칙(검사 규칙 이름과 뜻)과 `com.figma.*` 확장을 읽는 방법은 [tokens README](../tokens/README.md)의 "토큰 원본"에 있습니다.

## 함수

`src/`의 함수는 Node API에 의존하지 않아서 브라우저(Figma 플러그인)와 Node(tokens 빌드, 동기화 workflow) 어디서나 씁니다.

```ts
import {
  FIGMA_TOKEN_FILES,
  parseFigmaTokens,
  safeParseFigmaTokens,
  TokenValidationError,
} from "@gyeol-ui/figma-export";

// 키는 토큰 폴더 기준 경로, 값은 파일 내용(JSON 텍스트)이다
const files = {
  [FIGMA_TOKEN_FILES.primitive]: primitiveText,
  [FIGMA_TOKEN_FILES.semantic.light]: lightText,
  [FIGMA_TOKEN_FILES.semantic.dark]: darkText,
};

// 위반을 사용자에게 보여 줄 때: 결과로 받는다
const result = safeParseFigmaTokens(files);
if (!result.ok) {
  result.violations; // TokenViolation[]: [{ file, path?, rule, detail }, …]
}

// 위반이 곧 멈춰야 할 상황일 때(빌드 등): 던지게 둔다
try {
  parseFigmaTokens(files);
} catch (error) {
  if (error instanceof TokenValidationError) {
    error.violations; // TokenViolation[]: [{ file, path?, rule, detail }, …]
  }
}
```

| 이름 | 하는 일 |
|---|---|
| `parseFigmaTokens(files)` | 파일 묶음의 파일 구성과 토큰 JSON 규칙을 모두 검사하고, 파일마다 JSON 객체를 돌려줍니다(`{ primitive, semantic: { light, dark }, style }`). 위반이 있으면 `TokenValidationError`를 던집니다. 빌드처럼 검증 실패가 곧 멈춰야 할 상황인 곳에서 씁니다. |
| `safeParseFigmaTokens(files)` | `parseFigmaTokens`와 같은 검사를 하고, 던지지 않고 결과로 돌려줍니다. 통과하면 `{ ok: true, collections }`, 위반이 있으면 `{ ok: false, violations }`입니다. 플러그인 화면과 `figma-sync` workflow처럼 위반을 사용자에게 보여 주는 곳에서 씁니다. |
| `diffFigmaTokens({ before, after })` | 파일 묶음 두 개를 토큰 단위로 비교해 추가(`added`), 삭제(`removed`), 값 변경(`changed`)을 돌려줍니다. 아래 "토큰 비교"를 참고하세요. 두 묶음 모두 `parseFigmaTokens`로 검사하므로 위반이 있으면 `TokenValidationError`를 던집니다. |
| `encodeFileBundle(files)` | 파일 묶음(`FileBundle`, 경로 → 파일 내용 문자열)을 JSON 객체 하나로 쓰고 gzip으로 압축해 base64 문자열로 바꿉니다(`Promise<string>`). 토큰에 묶이지 않은 형식이라 토큰과 아이콘 묶음이 함께 씁니다. 플러그인이 동기화 workflow의 dispatch input으로 보냅니다. |
| `decodeFileBundle(input)` | `encodeFileBundle`이 만든 문자열을 파일 묶음으로 되돌립니다. 던지지 않고 결과로 돌려줍니다(`Promise<{ ok: true, files } \| { ok: false, violations }>`). input이 깨졌으면 `dispatch-input` 위반 하나가 담깁니다. 파일 구성과 내용은 검사하지 않으므로 돌려받은 묶음을 그 묶음의 검증 함수(토큰이면 `safeParseFigmaTokens`)로 검사합니다. 두 함수가 한 곳에 있어서 플러그인과 workflow가 같은 형식을 씁니다. |
| `parseFigmaIcons(files)` | 아이콘 SVG 묶음(파일 이름 → SVG 문자열)의 아이콘 규칙을 모두 검사하고, Icon(`{ name, svg }`)을 이름 순으로 돌려줍니다. 위반이 있으면 `IconValidationError`를 던집니다. 아래 "아이콘 검사와 비교"를 참고하세요. |
| `safeParseFigmaIcons(files)` | `parseFigmaIcons`와 같은 검사를 하고, 던지지 않고 결과로 돌려줍니다. 통과하면 `{ ok: true, icons }`, 위반이 있으면 `{ ok: false, violations }`입니다. |
| `diffFigmaIcons({ before, after })` | 아이콘 SVG 묶음 두 개를 Icon 단위로 비교해 추가(`added`), 삭제(`removed`), 변경(`changed`)을 원본 SVG와 함께 돌려줍니다. 두 묶음 모두 `parseFigmaIcons`로 검사하므로 위반이 있으면 `IconValidationError`를 던집니다. |
| `toIconCodeConnectBatch({ response, fileKey })` | Figma REST `GET /v1/files/:file_key/components` 응답에서 `Icons` 페이지의 컴포넌트만 골라 Code Connect Icon batch JSON(`{ templateFile, components: [{ url, name, component, importPath }] }`)을 Icon 이름 순으로 만듭니다. 응답 모양이 다르거나 Icon이 없으면 `Error`를, Icon 이름이 아이콘 이름 규칙을 어기면 `IconValidationError`를 던집니다. `figma-code-connect` workflow가 publish 전에 씁니다([아키텍처](../../docs/architecture.md)의 "Code Connect"). |
| `FIGMA_TOKEN_FILES` | 토큰 파일(Primitive, Semantic light·dark, Style)의 토큰 폴더 기준 경로입니다. Style 파일은 플러그인이 만들고, 첫 동기화 전까지 없어도 됩니다. |
| `TokenValidationError`, `IconValidationError` | 위반을 모두 `violations`에 담은 오류입니다. 메시지 첫 줄의 대상(`토큰 JSON이`, `아이콘 SVG가`)만 다르고 구현은 같습니다. |
| `TokenViolation`, `IconViolation`, `InputViolation` | 위반 하나의 타입입니다. 검증 대상마다 따로 두고, 위반에 없는 위치는 필드도 없습니다. 아래 "위반의 모양"을 참고하세요. |
| `formatViolation(violation)` | 위반 하나를 `파일 토큰경로 [규칙] 설명` 한 줄로 씁니다. 위반에 없는 파일과 토큰 경로는 뺍니다. 세 위반 타입을 모두 받습니다. 오류 메시지, 플러그인 화면, 동기화 workflow의 job 출력이 같은 모양을 씁니다. |
| `findTypographyReferences`, `TYPOGRAPHY_FIELDS` | Text Style의 필드 이름 목록과, 필드마다 가리키는 토큰 경로를 꺼내는 함수입니다. tokens 빌드가 Text Style을 필드마다 펼칠 때 씁니다. |
| `findShadowReferences`, `SHADOW_FIELDS` | Effect Style 한 겹의 필드 이름 목록과, 겹마다 필드가 가리키는 토큰 경로를 꺼내는 함수입니다. tokens 빌드가 Effect Style을 `box-shadow` 값으로 바꿀 때 씁니다. |
| `findAliasTarget`, `findComposedColor`, `isObject`, `isReference`, `roundToFourDigits` | 검증한 토큰에서 참조 대상, Composed Color를 꺼내는 등의 작은 함수입니다. tokens 빌드가 Style Dictionary 입력을 만들 때 씁니다. |

### 위반의 모양

위반 타입은 검증 대상마다 따로 있습니다. 위반을 쓰는 곳(플러그인 화면, workflow 스크립트)은 무엇을 검증했는지 이미 알고 있으므로 하나로 합치지 않았습니다.

| 타입 | 필드 | 나오는 곳 |
|---|---|---|
| `TokenViolation` | `file`, `path?`, `rule`, `detail` | `safeParseFigmaTokens`, `TokenValidationError`. `path`는 토큰 경로(`color.gray.900`)이고, 파일 자체의 위반(`token-files`, `token-json`)에는 없습니다. |
| `IconViolation` | `file`, `rule`, `detail` | `safeParseFigmaIcons`, `IconValidationError` |
| `InputViolation` | `rule`(`dispatch-input`), `detail` | `decodeFileBundle` |

```txt
Semantic/light.tokens.json bg-hover [reference-exists] 참조 대상 토큰이 없다: color.white
Semantic/dark.tokens.json [token-files] 파일이 없다
chevron-down.svg [icon-color] fill과 stroke에 쓰는 색은 하나여야 한다: #000, #fff
[dispatch-input] base64가 아니다
```

### 토큰 비교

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

### 아이콘 검사와 비교

아이콘 내보내기 플러그인, `figma-sync-icons` workflow, icons 빌드가 같은 검사를 씁니다. `.`으로 시작하는 파일(`.DS_Store` 등)은 Icon으로 보지 않고 검사하지 않습니다. 위반은 파일 이름 순입니다. 파일 하나가 곧 Icon 하나라서 위반은 `IconViolation`이고 토큰 경로(`path`)가 없습니다.

| 규칙 | 뜻 |
|---|---|
| `icon-name` | 파일 이름은 폴더 없이 영문 소문자로 시작하는 kebab-case에 `.svg`를 붙인 것이다. 예: `chevron-down.svg` |
| `icon-name-unique` | 파일 이름에서 만든 React 컴포넌트 이름이 겹치지 않는다. 예: `arrow-2.svg`와 `arrow2.svg`는 둘 다 `Arrow2Icon`이라 위반이다 |
| `icon-svg` | XML로 읽을 수 있고, 최상위 요소가 `<svg>` 하나다. 어기면 그 파일의 다른 규칙은 보지 않는다 |
| `icon-size` | 루트의 `width`, `height`는 `24`이고 `viewBox`는 `0 0 24 24`다 |
| `icon-element` | 루트 아래의 요소는 `path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `g`뿐이다 |
| `icon-color` | 모든 요소의 `fill`, `stroke` 속성에 쓰인 색은 하나뿐이다. `none`은 세지 않고, 대소문자는 무시한다. `style` 속성은 보지 않는다(Figma는 색을 속성으로 내보낸다) |

`diffFigmaIcons`는 Icon을 이름으로 구분하므로 이름을 바꾸면 삭제 하나와 추가 하나로 나옵니다. 변경 여부는 SVGO(`preset-default`와 `sortAttrs`)로 정리한 결과로 판단합니다. 속성 순서나 float 오차만 다르면 변경이 아니고, 색만 바뀌어도 변경입니다. 빌드 출력이 같더라도 저장소의 SVG가 Figma 원본과 어긋나지 않게 하려는 것입니다.

```ts
diffFigmaIcons({ before: mainFiles, after: exportedFiles });
// {
//   added: [{ name: "close", svg: "<svg …" }],
//   removed: [{ name: "x", svg: "<svg …" }],
//   changed: [{ name: "check", before: "<svg …", after: "<svg …" }],
// }
```

## 동기화 workflow 스크립트

[`scripts/figma-sync.ts`](./scripts/figma-sync.ts)는 `figma-sync` workflow(`.github/workflows/figma-sync.yml`)가 의존성 설치 없이 Node로 바로 돌리는 스크립트입니다. 그래서 같은 패키지의 `src/`를 상대 경로로 읽고, Node 내장 모듈 말고는 import하지 않습니다. `src/index.ts`는 아이콘 검증(SVGO)까지 다시 내보내므로 import하지 않고 토큰 모듈을 직접 import합니다. [`scripts/figma-sync.test.ts`](./scripts/figma-sync.test.ts)가 `node_modules` 없는 폴더에서 스크립트를 실제로 돌려 이를 확인합니다. 검증과 PR 본문 계산은 [`scripts/figma-sync.helper/prepare-figma-sync.ts`](./scripts/figma-sync.helper/prepare-figma-sync.ts)의 `prepareFigmaSync`가 하고, 통과하면 `packages/tokens/tokens/` 아래 네 파일만 덮어씁니다.

[`scripts/figma-sync-icons.ts`](./scripts/figma-sync-icons.ts)는 `figma-sync-icons` workflow(`.github/workflows/figma-sync-icons.yml`)가 Node로 바로 돌리는 스크립트입니다. 같은 패키지의 `src/`를 상대 경로로 읽지만, 아이콘 검증과 비교가 SVGO를 쓰므로 workflow가 이 패키지의 `dependencies`만 먼저 설치합니다. 검증과 PR 본문 계산은 [`scripts/figma-sync-icons.helper/prepare-figma-sync-icons.ts`](./scripts/figma-sync-icons.helper/prepare-figma-sync-icons.ts)의 `prepareFigmaSyncIcons`가 하고, 통과하면 `packages/icons/svg/`를 input의 Icon으로 맞춥니다. 묶음에 없는 SVG는 지웁니다. 다만 Icon이 하나도 없는 묶음은 `main`의 Icon을 모두 지우게 되므로 실패로 막습니다.

## 개발

저장소 루트에서 의존성을 설치한 뒤 이 폴더에서 실행합니다.

| 명령 | 하는 일 |
|---|---|
| `pnpm build` | tsdown으로 `src/index.ts`에서 `dist/`에 ESM과 타입 선언을 만든다 |
| `pnpm lint` | oxlint로 코드를 검사한다 |
| `pnpm test` | Vitest로 테스트를 실행한다 |
| `pnpm typecheck` | `tsc`로 타입을 검사한다. `src/`는 Node 타입 없이 한 번 더 검사한다(`src/tsconfig.json`). `src/`에서 Node API를 쓰면 실패한다 |

함수가 무엇을 받아 무엇을 돌려주는지는 각 파일 옆의 `*.test.ts`에서 볼 수 있습니다.

[`fixtures/`](./fixtures/)에는 2026-12에 Figma 라이브러리의 같은 순간에서 뜬 토큰 fixture가 있습니다. 손으로 고친 곳은 없습니다.

- `snapshot.json`: Plugin API로 읽은 collection, variable, 로컬 Text Style, Effect Style입니다. 토큰 내보내기 플러그인의 main이 UI로 보내는 모양 그대로입니다.
- `Primitive/`, `Semantic/`: 그 순간에 Figma에서 받은 Variables 기본 export입니다. Figma가 낸 형식 그대로 두므로 Prettier가 건드리지 않습니다.
- `Style/default.tokens.json`: 그 순간의 Style을 내보냈을 때 나와야 하는 Style 파일입니다. Style은 기본 export에 나오지 않아 Figma에서 뜰 수 없으므로 손으로 썼고, 스냅샷의 Style과 맞는지 확인했습니다(ADR-0012).

`snapshot.json`을 뺀 네 파일은 토큰 폴더와 같은 구조입니다. 토큰 내보내기 플러그인의 변환기는 스냅샷을 입력으로, 네 파일을 기대값으로 테스트하고, 이 패키지와 tokens 빌드 테스트도 네 파일을 읽습니다. 두 패키지는 이 fixture를 파일 경로로 읽고, 테스트 helper `readFigmaExportFixture`가 네 파일을 토큰 폴더 기준 경로로 묶어 돌려줍니다. Style이 비었을 때처럼 fixture와 다른 입력이 필요한 테스트는 그 테스트 안에서 입력을 고쳐 만듭니다.

fixture는 실제 토큰의 사본이 아니라 변환기와 빌드의 정답지라서, Figma에서 값을 바꾸거나 변수를 더하는 것만으로는 다시 뜨지 않습니다. Figma가 export 형식을 바꾸거나, fixture에 없는 모양(새 변수 타입이나 scope, 새 그룹 구조, 새 종류의 Style)을 쓰기 시작하면 다음처럼 다시 뜨고, 이 패키지, tokens 빌드, 변환기를 함께 고칩니다.

1. Figma 라이브러리 파일(file key `dXV2PHLnvNOd0h2pJwh2Db`)에서 Figma MCP `use_figma`로 플러그인 main의 `readVariablesSnapshot`, `readStylesSnapshot`과 같은 코드를 실행해 두 결과를 합친 객체를 `snapshot.json`에 씁니다.
2. 같은 순간에 Figma에서 Variables를 기본 export로 내보내 `Primitive.zip`, `Semantic.zip`의 파일을 `Primitive/`, `Semantic/`에 그대로 넣습니다. 기본 export는 Plugin API로 할 수 없어 사람이 합니다.
3. Style이 바뀌었으면 `Style/default.tokens.json`을 손으로 고칩니다.

[`fixtures/icons/`](./fixtures/icons/)에는 2026-12에 Figma 라이브러리 `Icons` 페이지의 Icon 컴포넌트(Figma) 12개를 SVG로 뜬 것이 있습니다. 파일 이름은 `<컴포넌트 이름>.svg`입니다. 아이콘 검증, 비교, icons 빌드 테스트가 이 fixture를 실제 Figma 출력으로 삼습니다. 테스트에서는 [`__test__/icon-export-fixture.ts`](./__test__/icon-export-fixture.ts)의 `readIconExportFixture`로 "파일 이름 → SVG 문자열" 묶음을 읽습니다. 토큰 fixture처럼 Prettier가 건드리지 않습니다.

`Icons` 페이지의 Icon을 바꾸거나 Figma가 SVG 형식을 바꾸면 다음처럼 다시 뜹니다. 플러그인의 아이콘 내보내기와 같은 방식(`exportAsync`, `SVG_STRING`, 기본 옵션)이어야 합니다.

1. Figma 라이브러리 파일(file key `dXV2PHLnvNOd0h2pJwh2Db`)에서 Figma MCP `use_figma`로 아래 코드를 실행합니다. 개발 플러그인 콘솔에서 실행해도 됩니다.

   ```js
   const page = figma.root.children.find((p) => p.name === "Icons");
   await figma.setCurrentPageAsync(page);
   const out = {};
   for (const c of page.children.filter((n) => n.type === "COMPONENT")) {
     out[c.name] = await c.exportAsync({ format: "SVG_STRING" });
   }
   return out;
   ```

2. 돌려받은 객체의 값마다 `fixtures/icons/<키>.svg`에 그대로 씁니다. 끝의 줄바꿈까지 바꾸지 않습니다. Figma에서 지운 Icon의 파일은 지웁니다.

[`fixtures/figma-components.json`](./fixtures/figma-components.json)은 Figma REST `GET /v1/files/:file_key/components` 응답입니다. `toIconCodeConnectBatch` 테스트와, CI가 토큰 없이 Icon batch JSON을 만들어 `figma connect parse`를 돌리는 데 씁니다. 테스트에서는 [`__test__/figma-components-fixture.ts`](./__test__/figma-components-fixture.ts)의 `readFigmaComponentsFixture`로 읽습니다.

2026-12에 라이브러리 파일에서 받은 실제 응답입니다(`Icons` 페이지의 Icon 13개와 `Button` 페이지의 variant 54개). 공개 저장소에 두므로 `user`와 `thumbnail_url`만 자리 값으로 바꿨습니다. 함수가 읽지 않는 필드입니다. 실제 응답은 REST 문서와 조금 달라서, `containing_frame`의 노드 id가 `nodeId`이고 `containingStateGroup`이 객체입니다.

Figma가 응답 형식을 바꾸거나 `Icons` 페이지의 Icon이 바뀌어 테스트 기대값을 고칠 때 다시 받습니다. scope `library_content:read`가 있는 Figma PAT가 필요합니다. 받은 뒤 위의 두 필드를 다시 자리 값으로 바꿉니다.

```sh
curl -H "X-Figma-Token: $FIGMA_ACCESS_TOKEN" https://api.figma.com/v1/files/dXV2PHLnvNOd0h2pJwh2Db/components > fixtures/figma-components.json
```
