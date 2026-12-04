# 코딩 규칙

코드를 쓰고 리뷰할 때 따르는 규칙이다. 구조와 도구의 규칙은 [아키텍처](./architecture.md)를 따른다. lint, format, typecheck가 잡는 것은 여기에 적지 않는다.

대상은 `packages/`, `apps/`와 저장소 루트 `scripts/`의 코드다. 학습 노트의 공통 스크립트(`docs/learning/`)는 대상이 아니다.

## 함수 인자

인자가 둘 이상인 함수는 아래 두 모양 중 하나로 쓴다. 호출하는 코드만 읽어도 각 값이 무엇인지 보이게 하려는 것이다.

### 주 인자 + options

주 인자 하나가 함수 이름만으로 무엇인지 분명하고, 나머지가 모두 생략할 수 있는 설정일 때 쓴다. options는 객체이고 통째로 생략할 수 있다.

```ts
function buildTokens(tokensDir: string, options: { verbose?: boolean } = {}) {}

buildTokens("tokens/");
buildTokens("tokens/", { verbose: true });
```

### 객체 하나

반드시 넘겨야 하는 값이 둘 이상이면 이름 붙은 객체 하나로 받는다.

```ts
function hasTokenAtPath({ group, path }: { group: DesignTokens; path: readonly string[] }) {}

hasTokenAtPath({ group: semantic, path: token.path });
```

### 정하는 방법

| 인자 | 모양 |
|---|---|
| 하나 | 그대로 `f(value)` |
| 필수 하나 + 생략할 수 있는 설정 | 주 인자 + options `f(value, options?)` |
| 필수 둘 이상 | 객체 하나 `f({ a, b })` |

### 예외

시그니처를 바깥에서 정한 콜백은 그 시그니처를 따른다. 예: `Array.prototype.map`, `reduce`의 콜백, Style Dictionary의 `FormatFn`, Vitest의 테스트 함수.

클래스를 병합하는 함수(`cn`, `mergeClassName(base, className)`)는 인자를 순서대로 받는다. `clsx`, `tailwind-merge`의 관례대로 뒤에 오는 클래스가 이기므로, 인자의 순서 자체가 뜻이기 때문이다.

## 함수를 만드는 함수

함수를 돌려주는 함수는 이름을 `create`로 시작한다. 호출하는 코드만 읽어도 돌려받는 것이 값이 아니라 함수라는 것이 보이게 하려는 것이다.

```ts
const createColorSchemeFormat =
  ({ colorScheme, selectors }: { … }): FormatFn =>
  ({ dictionary }) => …;
```

`mergeClassName`은 예외로 `create`로 시작하지 않는다. 돌려주는 함수가 Base UI의 `className` 값(`string | ((state) => string)`) 자체이고, `className={mergeClassName(…)}` 자리에서 값으로 읽히기 때문이다.

바깥에서 함수를 요구할 때(예: Style Dictionary의 format)만 함수를 만든다. 인자를 미리 받아 둘 이유가 없으면 커링하지 않고 인자를 한 번에 받는 함수로 쓴다. 콜백 자리에서는 화살표 함수로 감싸 부른다.

```ts
// 하지 않는다: map에 넘기려고 dictionary를 먼저 받는다
dictionary.allTokens.map(withColorMix(dictionary));

// 한다
dictionary.allTokens.map((token) => applyColorMix({ token, dictionary }));
```

## 함수 이름

함수 이름은 하는 일을 드러내는 동사로 시작한다. `colorMix`처럼 명사만 쓰거나 `aliasRefOf`처럼 `…Of`로 끝내지 않는다. 호출하는 코드에서 함수 이름과 값 이름이 헷갈리지 않고, 이름만 보고 함수가 무엇을 하는지 알게 하려는 것이다.

단, 한 모양을 다른 모양으로 바꾸는 함수는 동사가 아니어도 JS 표준(`toString`, `toSorted`)처럼 `to`로 시작한다. 바꾼 결과가 무엇인지 이름 앞쪽에 바로 드러나기 때문이다(`toCssName`).

```ts
// 하지 않는다
const aliasRefOf = (token: Token): string | undefined => …;
function colorMix({ variable, alpha }: { … }): string {}

// 한다
const findAliasRef = (token: Token): string | undefined => …;
function formatColorMix({ variable, alpha }: { … }): string {}
```

모든 함수를 `get`으로 시작하지 않는다. `get`은 이미 있는 값을 그대로 꺼낼 때만 쓰고, 값을 만들거나 바꾸는 함수는 그 일을 드러내는 동사를 고른다.

여러 개를 다루는 함수도 `collect`, `list`처럼 "여러 개를 모은다"는 동사를 쓰지 않는다. 범위가 넓어서 실제로 하는 일(나누기, 펼치기, 찾기)이 이름에 드러나지 않는다. 무엇을 기준으로 어떻게 하는지 드러나는 동사를 고른다.

```ts
// 하지 않는다: 무엇을 기준으로 모으는지 보이지 않는다
function collectTokenSections(tokens: readonly PublicToken[]): TokensByCategory {}

// 한다
function groupTokensByCategory(tokens: readonly PublicToken[]): TokensByCategory {}
```

| 하는 일 | 동사 | 예 |
|---|---|---|
| 조건에 맞는 것을 찾는다. 없을 수도 있다(하나면 `undefined`, 여러 개면 빈 배열) | `find` | `findAliasTarget`, `findRules` |
| 기준에 따라 나눈다 | `group…By…` | `groupTokensByCategory` |
| 중첩된 구조를 한 줄로 펼친다 | `flatten` | `flattenTokenGroup` |
| 문자열을 읽어 값으로 푼다 | `parse` | `parseFigmaTokens` |
| 값을 출력용 문자열로 쓴다 | `format` | `formatColorMix` |
| 한 모양을 다른 모양으로 바꾼다 | `to` | `toCssName`, `toViolation` |
| 파일이나 원본에서 읽는다 | `read` | `readTokenFiles` |
| 규칙을 검사해 위반을 돌려준다 | `check` | `checkKebabCase` |
| 참거짓을 돌려준다 | `is`, `has` | `isReference` |
| 함수를 돌려준다 | `create` | 아래 "함수를 만드는 함수" |

## 실패 처리

실패를 사용자에게 보여 주는 경계의 함수는 예상된 실패를 던지지 않고 결과로 돌려준다. 경계는 플러그인 화면이 부르는 함수(GitHub 호출, `main` 읽기)와 workflow 진입 함수다. 예상된 실패는 외부 응답(401, 404, 네트워크 오류)이나 잘못된 입력처럼 정상 흐름에서 늘 일어날 수 있는 실패다.

```ts
type GitHubResult<T> = ({ ok: true } & T) | { ok: false; reason: string };

export async function dispatchFigmaSync(…): Promise<GitHubResult<{ runUrl: string }>> {}

const response = await dispatchFigmaSync(…);
if (!response.ok) return showReason(response.reason);
openRunPage(response.runUrl); // ok를 확인하기 전에는 runUrl을 꺼낼 수 없다
```

TypeScript는 함수가 무엇을 던지는지 시그니처에 드러내지 않는다. 결과로 돌려주면 호출하는 쪽이 실패 분기를 빠뜨렸을 때 타입 오류가 난다.

- 결과를 돌려주는 함수는 안에서 부르는 함수의 예상된 실패를 모두 잡아 결과로 바꾼다. 하나라도 새어 나가면 호출하는 쪽에 안전망이 없다.
- 경계 안쪽의 함수는 위반을 담은 오류 클래스를 던져도 된다. 경계에서 잡아 결과로 바꾼다. 결과를 돌려주는 짝(아래 `safeParse…`)이 있으면 잡지 않고 그것을 쓴다.
- 버그나 실행 환경 문제(토큰 폴더가 없다 등)는 결과로 바꾸지 않고 던진다.

같은 검사를 던지는 쪽과 결과로 받는 쪽이 모두 쓰면 함수를 `parse…`/`safeParse…` 한 쌍으로 둔다(zod의 `parse`/`safeParse`와 같다). `safeParse…`가 검사를 하고 `{ ok: true, … } | { ok: false, violations }`를 돌려주며, `parse…`는 그것을 불러 실패면 오류 클래스를 던진다. 검사를 두 번 구현하지 않는다. 경계는 `safeParse…`를 써서 `try/catch` 없이 실패를 분기하고, 검증 실패가 곧 멈춰야 할 곳(빌드 등)은 `parse…`를 쓴다.

```ts
const parsed = safeParseFigmaTokens(files); // 플러그인 화면, workflow 진입
if (!parsed.ok) return { status: "invalid", violations: parsed.violations };

const collections = parseFigmaTokens(files); // tokens 빌드: 위반이면 멈춘다
```

## 파일 위치

### 같이 두고, 필요하면 나눈다

hook, 함수, 상수, 컴포넌트는 처음에는 쓰는 파일 안에 두고 export하지 않는다. 나눌 이유가 생기면 그때 나눈다. 예: 다른 파일에서도 쓰게 됐다, 한 파일에 여러 관심사가 섞여 읽기 어려워졌다.

나눈 파일은 쓰는 곳 옆에 둔다. 폴더만 보고도 누가 무엇을 쓰는지 알 수 있게 하려는 것이다.

| 나눈 것 | 두는 곳 |
|---|---|
| 한 모듈만 쓰는 로직 | `<모듈>.helper.ts`. 한 파일에 담기 어려우면 `<모듈>.helper/` |
| 한 컴포넌트가 직접 그리는 하위 컴포넌트 | `<컴포넌트>.sub/` |
| 여러 곳이 함께 쓰는 것 | 쓰는 곳들의 가장 가까운 공통 조상 폴더 아래 `@shared/` |

```text
src/
├── main.ts                  # Figma 샌드박스 진입점
├── @shared/                 # main.ts와 ui/가 함께 쓴다
│   └── messages.type.ts
└── ui/
    ├── App.tsx              # 명령에 따라 TokenExport나 IconExport를 그린다
    ├── @shared/             # App과 그 하위가 함께 쓴다
    │   └── post-to-main.ts
    └── App.sub/             # App이 그린다
        ├── TokenExport.tsx
        ├── IconExport.tsx
        ├── @shared/         # TokenExport, IconExport와 그 하위가 함께 쓴다
        │   ├── sub/         # 함께 그리는 컴포넌트
        │   │   ├── SyncPanel.tsx
        │   │   └── SyncPanel.helper/
        │   │       ├── format-pr-title.ts
        │   │       └── sync-target.type.ts   # SyncPanel의 prop 타입
        │   └── helper/      # 함께 쓰는 로직
        │       └── read-main-files.ts
        ├── TokenExport.helper/   # TokenExport만 쓴다
        │   ├── to-figma-export.ts
        │   └── to-figma-export.helper.ts   # to-figma-export만 쓴다
        └── TokenExport.sub/      # TokenExport가 그린다
            └── TokenStateView.tsx
```

### `.helper`: 한 모듈의 로직을 쪼갠 파일

- 순수 함수만 두는 곳이 아니다. 그 모듈만 쓰는 로직이면 GitHub 호출처럼 바깥에 의존하는 코드도 둔다.
- 기본은 `<모듈>.helper.ts` 파일 하나다. 한 파일에 담기 어려울 때만 `<모듈>.helper/` 폴더로 나눈다.
- 폴더에서는 파일 하나에 함수 하나를 두고, 파일 이름은 그 함수 이름을 kebab-case로 짓는다(예: `formatPrTitle` → `format-pr-title.ts`). 그 함수만 쓰는 작은 함수는 같은 파일에 둔다. 함께 쓰는 내부 함수가 있어 함수마다 나누기 어려우면 파일 하나에 여러 함수를 둬도 된다.
- helper의 로직을 다시 쪼갤 때는 `<모듈>.helper/` 폴더 안에서만 쪼갠다. `<모듈>.helper.ts` 파일 하나일 때 쪼갤 것이 생기면 먼저 폴더로 바꾸고, 폴더 안에 `<helper>.helper.ts`를 둔다. 예: `App.sub/TokenExport.helper/to-figma-export.ts`만 쓰는 로직 → `App.sub/TokenExport.helper/to-figma-export.helper.ts`.
- 입력을 받아 값을 돌려주는 순수 함수는 테스트를 쓴다(아래 "helper와 입출력 문서").

### `.sub`: 하위 컴포넌트

- 컴포넌트가 직접 그리는 하위 컴포넌트를 파일 하나에 하나씩 둔다. 파일 이름은 컴포넌트 이름 그대로 쓴다(예: `App.sub/TokenExport.tsx`, 그 아래 `App.sub/TokenExport.sub/TokenStateView.tsx`).
- 그 하위 컴포넌트 안에서만 쓰는 작은 컴포넌트는 같은 파일에 둔다.
- 스토리 파일이 그리는 하위 컴포넌트는 `.stories`를 뺀 이름으로 `.sub/`를 만든다. 예: `Tokens.stories.tsx` → `Tokens.sub/TokenSection.tsx`.

### `@shared`: 여러 곳이 함께 쓰는 것

- 쓰는 곳들의 가장 가까운 공통 조상 폴더 아래 `@shared/`에 둔다. 예: main과 UI가 함께 쓰는 메시지 타입은 `src/@shared/`, UI 안에서만 함께 쓰는 것은 `src/ui/@shared/`에 둔다.
- 한 곳만 쓰게 되면 그곳의 `.helper`로 옮긴다.
- 함께 쓰는 컴포넌트와 로직이 한 `@shared/`에 섞이면 컴포넌트는 `sub/`, 로직(함수, hook, 상수)은 `helper/`로 나눈다. 컴포넌트가 없는 `@shared/`는 나누지 않는다. 예: `App.sub/@shared/sub/SyncPanel.tsx`, `App.sub/@shared/helper/read-main-files.ts`.
- 타입만 있는 파일(`.type`)은 그 타입의 주인 모듈 옆에 둔다. 주인은 그 타입을 정의하는 쪽이다(컴포넌트의 prop 타입이면 그 컴포넌트, 화면 상태면 그 화면). 주인의 `.helper`에 두고, 다른 곳은 값을 만들거나 받기만 하면서 그 경로로 import한다. 예: `SyncPanel`의 prop 타입은 `@shared/sub/SyncPanel.helper/sync-target.type.ts`, `TokenExport` 화면 상태는 `TokenExport.helper/token-export-state.type.ts`. 주인을 정할 수 없을 때만(예: main과 UI가 주고받는 메시지 타입) `@shared/`에 두고, 그 `@shared/`가 `sub/`와 `helper/`로 나뉘어 있으면 `type/`에 둔다.
- 상대 경로로 import한다(`./@shared/messages.type.ts`). 경로 별칭은 쓰지 않는다([아키텍처](./architecture.md)).

### `.type`: 타입만 있는 파일

값(함수, 상수, 클래스) 없이 타입만 export하는 파일은 이름에 `.type`을 붙인다(예: `messages.type.ts`, `token-export-state.type.ts`). 파일 이름만 보고도 런타임 코드가 없다는 것을 알 수 있게 하려는 것이다. 값을 하나라도 export하게 되면 `.type`을 뗀다.

### `react`의 Part 파일

`react`의 Part는 처음부터 공개 API이므로, "같이 두고, 필요하면 나눈다"의 예외로 처음부터 Part 하나를 파일 하나에 둔다. 그 밖의 코드(Part 하나만 쓰는 hook, 상수, 하위 컴포넌트)는 위 규칙(`.helper`, `.sub`, `@shared`)을 그대로 따른다.

```text
packages/react/src/
├── index.ts                 # export * as Dialog from "./dialog/index.parts"; export { Button } from "./button"; …
├── @shared/                 # 여러 컴포넌트가 함께 쓴다(cn, mergeClassName 등)
├── button/                  # Part가 하나뿐: index.parts.ts 없이
│   ├── index.ts
│   ├── Button.tsx
│   └── Button.figma.ts      # Code Connect template(architecture "Code Connect")
└── dialog/                  # 폴더 이름 = subpath 이름(kebab-case)
    ├── index.ts             # subpath 진입점: export * as Dialog from "./index.parts"
    ├── index.parts.ts       # export { DialogRoot as Root } from "./DialogRoot"; …
    ├── Dialog.stories.tsx   # 스토리와 테스트는 컴포넌트마다 하나. Part를 조합해 그린다
    ├── Dialog.test.tsx      # 동작 테스트. 스토리를 가져오지 않고 직접 그린다
    ├── DialogRoot.tsx       # Part 하나 = 파일 하나, 이름은 <컴포넌트><Part>
    ├── DialogTrigger.tsx
    ├── DialogTrigger.helper.ts       # DialogTrigger만 쓴다
    ├── DialogTrigger.helper.test.ts  # helper의 순수 함수는 옆에서 테스트한다
    └── @shared/
        └── dialog-context.ts    # 여러 Part가 함께 쓴다
```

- Part는 컴포넌트 폴더에 평평하게 둔다. Base UI처럼 Part마다 하위 폴더(`root/DialogRoot.tsx`)를 두지 않는다. Part 하나만 쓰는 코드는 `.helper`로 옆에 둘 수 있어서다.
- 스토리와 테스트는 Part마다 두지 않고 컴포넌트마다 `<컴포넌트>.stories.tsx`, `<컴포넌트>.test.tsx` 하나씩을 컴포넌트 폴더에 둔다. Part는 다른 Part와 조합해야 동작하고, APG 동작(Esc로 닫기, focus 돌려주기)도 여러 Part에 걸치기 때문이다. `.helper`와 `@shared`의 순수 함수는 이 예외가 아니며, "helper와 입출력 문서"대로 그 파일 옆에서 테스트한다.
- Part의 타입은 Part 파일 안에서 컴포넌트와 같은 이름의 타입 전용 `namespace`로 붙인다(`export namespace DialogRoot { export type Props = DialogRootProps }`).

## Base UI 위의 컴포넌트

- 동작과 DOM은 Base UI를 그대로 따른다(예: Checkbox는 `span role="checkbox"`와 숨긴 input, Dialog를 열 때 처음 포커스 위치). 바꾸면 그 컴포넌트 스펙에 이유를 적는다. 바꾸는 수단은 Base UI의 prop, 감싸는 Part의 기본값이고, 바꾼 동작은 테스트로 고정한다.
- Part는 Base UI Part 하나를 감싼다. variant prop(`cva` key)만 구조 분해로 빼서 `cva`에 넘기고, `render`, `style`을 포함한 나머지 props는 Base UI Part에 그대로 넘긴다.
- Part의 타입은 Base UI의 `Props`/`State`에서 만든다. `BaseUIComponentProps` 같은 `internals/` 경로의 타입은 쓰지 않는다.
  ```tsx
  export namespace TabsList {
    export interface Props extends BaseTabs.List.Props, VariantProps<typeof tabsListVariants> {}
    export type State = BaseTabs.List.State;
  }
  ```
- 공개 타입이 참조하는 값에는 타입을 직접 적는다. `isolatedDeclarations`가 켜져 있어 추론에 맡기면 TS9010으로 실패하기 때문이다. `cva` 결과는 variant 값을 함수 타입에 적는다. 값을 잘못 적으면 `cva` 결과와 맞지 않아 타입 오류가 난다. `forwardRef` 결과는 `forwardRef`가 돌려주는 타입 그대로 `ForwardRefExoticComponent<PropsWithoutRef<Props> & RefAttributes<…>>`로 적는다. Base UI의 `Props`에는 `ref`가 들어 있어서, `PropsWithoutRef` 없이 적으면 `@types/react` 18에서 `RefAttributes`의 문자열 ref와 맞지 않아 타입 오류가 난다(`react-18` job이 잡는다).
  ```tsx
  const tabsListVariants: (props?: { size?: "sm" | "md" | null | undefined }) => string = cva("…", {
    variants: { size: { sm: "…", md: "…" } },
  });
  ```
- `className`은 `@shared/merge-class-name.ts`의 `mergeClassName(base, className)`으로 만든 함수를 Base UI에 넘긴다. 이 함수는 state를 받아 사용자의 `className`이 함수면 먼저 부르고, `cn(base, 사용자 클래스)`를 돌려준다. `cn(…, className)`에 그대로 넣으면 함수형 `className`이 타입 검사를 통과한 채 런타임에 사라지기 때문이다.
  ```tsx
  className={mergeClassName(tabsListVariants({ size }), className)}
  ```
- ref는 이름 있는 함수를 `forwardRef`로 감싸 넘긴다(`forwardRef<React.ComponentRef<typeof BaseTabs.List>, TabsList.Props>(function TabsList(…))`). ref 타입은 손으로 쓰지 않고 Base UI Part에서 가져온다(Button은 `HTMLButtonElement`가 아니라 `HTMLElement`다). 함수 이름이 DevTools에 보이므로 `displayName`은 두지 않는다.
- 직접 만드는 Part(Text/Heading)는 `useRender`와 `mergeProps`로 그린다. 타입은 `useRender.ComponentProps<'p', State>`에서 `className`만 Base UI Part와 같은 `string | ((state) => string | undefined)`로 바꾸고, 함수형 `className`은 `useRender`에 넘기기 전에 풀어 둔다. ref는 `forwardRef`로 받아 `useRender`의 `ref`에 넘긴다.
- variant 값은 State Attribute로 내지 않는다(`data-variant` 없음). 자식 Part가 부모의 variant를 알아야 하면 context로 넘긴다. 사용자에게 스타일 훅으로 내보내야 하면 그 컴포넌트 스펙에서 정한다.

## 컴포넌트 props

- prop 이름은 Base UI의 어휘를 따른다(`disabled`, `checked`, `open`, `orientation`). boolean prop에 `is` 접두어를 붙이지 않는다(React Aria의 `isDisabled`가 아니라 `disabled`). prop, State Attribute(`data-disabled`), Figma property(`disabled`)가 한 단어로 이어지게 하려는 것이다.
- 제어할 수 있는 값은 `x`, `defaultX`, `onXChange` 세 개로 둔다(`checked`/`defaultChecked`/`onCheckedChange`, `value`/`defaultValue`/`onValueChange`).
- prop의 문자열 값은 소문자 kebab-case로 쓴다(`side="inline-start"`). `cva` variant의 key도 같다. Figma variant 값을 글자 그대로 맞추는 규칙은 [아키텍처](./architecture.md)의 "Figma 컴포넌트 이름"에 있다.

## State Attribute

[State Attribute](../GLOSSARY.md)의 이름과 값은 아래 규칙을 따른다. Phase 1의 이름 목록은 [아키텍처](./architecture.md)의 "State Attribute"에 있다.

- 이름은 Base UI를 따른다. Base UI와 다른 이름을 쓰면 그 컴포넌트 스펙에 이유를 적는다.
- 조작으로 바뀌는 상태는 값마다 불리언 속성 하나로 낸다(`data-checked`, `data-indeterminate`). 값이 셋이어도 `data-state="…"`처럼 한 속성에 담지 않는다. 겹치는 상태(체크됐고 비활성)를 따로 붙이고, Tailwind에서 `data-checked:`처럼 짧게 쓰게 하려는 것이다.
- 설정이나 배치(방향, 위치, 정렬)만 값으로 낸다(`data-orientation="vertical"`, `data-side="top"`).
- 불리언 속성은 참이면 빈 문자열, 거짓이면 속성을 뺀다. `data-checked="false"`를 그리면 속성이 있는 것으로 판정되어 `data-checked:` 스타일이 걸린다.
- 꺼진 쪽에도 고유한 모양이 있는 상태는 반대쪽 속성도 낸다(`data-open`/`data-closed`, `data-checked`/`data-unchecked`). 반대쪽이 없으면 `not-data-checked:`로 써야 하고, 이 선택자는 indeterminate에도 걸린다. `data-disabled` 같은 나머지는 켜졌을 때만 낸다.
- Popup을 여는 `Trigger`에는 `data-open` 대신 `data-popup-open`을 낸다. Trigger 자신이 열리는 것이 아니고, 조상에서 `data-open:`을 써도 Trigger와 Popup이 섞이지 않게 하려는 것이다.
- `:hover`, `:active`, `:focus-visible`처럼 CSS 의사 클래스가 잡는 상태는 내지 않는다. CSS가 DOM만 보고 알 수 없는 상태(키보드로 옮긴 Menu 항목의 `data-highlighted` 등)만 낸다.
- aria 속성이 같은 상태를 담아도 State Attribute를 같은 요소에 함께 둔다(`aria-checked`와 `data-checked`). aria는 보조 기술을 위해, State Attribute는 스타일을 위해 둔다. 스타일은 State Attribute만 선택자로 쓰고 aria 속성을 선택자로 쓰지 않는다. `Popup`처럼 상태를 담는 aria가 없는 Part도 있기 때문이다.

## 컴포넌트 스타일

`react` 컴포넌트의 Tailwind 클래스는 아래 규칙을 따른다. 배포 방식은 [아키텍처](./architecture.md)의 "컴포넌트 스타일"에 있다.

- 클래스는 완전한 문자열 리터럴로 쓴다. `` `bg-${tone}` ``처럼 런타임에 조각을 이어 붙이지 않는다. 사용자의 Tailwind가 `dist`를 스캔해 문자열에 그대로 적힌 클래스만 생성하기 때문이다. 값에 따라 클래스가 달라지면 완전한 클래스를 값으로 가진 객체로 고른다.
  ```tsx
  // ✗ 생성되지 않는다
  const className = `bg-bg-${tone}`;
  // ✓
  const className = { accent: "bg-bg-accent", subtle: "bg-bg-subtle" }[tone];
  ```
- variant와 size처럼 prop에 따라 바뀌는 클래스는 `cva`로 쓴다. 함수 밖의 객체 맵은 `prettier-plugin-tailwindcss`가 정렬하지 않는다.
- 상태에 따른 스타일은 prop으로 분기하지 않고 State Attribute variant(`data-checked:`, `data-disabled:`)로 쓴다.
- 사용자의 `className`은 `cn`의 마지막 인자로 넘긴다. 뒤에 오는 클래스가 겹치는 앞 클래스를 지운다. Part에서는 `mergeClassName`이 이 순서로 합친다("Base UI 위의 컴포넌트").
- 포커스 표시는 `focus-visible:` variant에서 `outline`과 포커스 링 토큰으로 그린다(`focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-outline-focus`). `ring`(box-shadow)은 Windows 고대비 모드(forced-colors)에서 사라지므로 쓰지 않는다.
- 커서와 글자 선택은 아래처럼 맞춘다. 컴포넌트마다 따로 정하면 같은 화면에서 커서가 제각각이 되기 때문이다.
  - 누르면 동작을 실행하는 컨트롤(Button, 탭, 메뉴 항목처럼)에는 `select-none`을 둔다. 연달아 누를 때 라벨 글자가 선택되지 않게 하려는 것이다. 글자를 입력하거나 고르는 컴포넌트(텍스트 입력)에는 두지 않는다.
  - 비활성 상태에는 `data-disabled:cursor-not-allowed`를 둔다.
  - 진행 중 상태(Button의 `loading`)에는 `data-loading:cursor-wait`를 둔다. 진행 중에도 `data-disabled`가 함께 붙으므로 비활성 커서는 `data-disabled:not-data-loading:cursor-not-allowed`로 쓴다. 커서는 포인터가 그 컨트롤 위에 있을 때만 보이므로 그 컨트롤을 기준으로 고른다. CSS 명세에서 `wait`는 작업 중이라 쓸 수 없고, `progress`는 작업 중이지만 쓸 수 있다는 뜻이다. 진행 중인 컨트롤은 누를 수 없으므로 `wait`이고, 바빠서 못 쓰는 상태라 `not-allowed`(쓸 수 없음)와도 구분된다.
  - 활성 상태에는 `cursor-pointer`를 둔다. 누를 수 있다는 신호로 손가락 커서를 기대하는 웹 사용자가 많기 때문이다. Tailwind v4 preflight는 v3와 달리 버튼에 `cursor: pointer`를 주지 않으므로 컴포넌트가 직접 붙인다. Tailwind는 CSS 명세가 `pointer`를 링크 커서로 정의한다는 이유로 기본값에서 뺐다([tailwindcss#8962](https://github.com/tailwindlabs/tailwindcss/pull/8962), v4 업그레이드 가이드). 기본값은 바꾸지 않고 컴포넌트 클래스로만 붙여, 사용자가 `className`으로 덮을 수 있게 한다.
- 글자, 그림자, 전환 시간과 easing은 토큰 클래스(`text-body-md`, `shadow-raised`, `duration-fast`, `ease-standard`)로만 쓴다. 필요한 값이 없으면 임의값을 쓰지 않고 Figma에 토큰을 더한다.

## 다른 패키지 import

- `react` 안에서 Icon은 subpath로 하나씩 import한다(`import { CheckIcon } from "@gyeol-ui/icons/check"`). root(`@gyeol-ui/icons`)에서 가져오면 Vite dev 서버처럼 번들하지 않는 환경에서 사용자가 모든 Icon 모듈을 불러오게 된다.
- `react`는 Icon을 다시 export하지 않는다. 사용자는 `@gyeol-ui/icons`에서 직접 가져온다. 가져오는 길을 하나로 두고, `react`의 공개 API가 Icon 목록 때문에 바뀌지 않게 하려는 것이다.

## 파일 안의 배치

### 핵심을 먼저, 세부를 아래에

파일은 위에서 아래로 읽을 때 핵심부터 보이게 쓴다. import 다음에 그 파일의 핵심(export하는 컴포넌트나 함수)을 두고, 그 아래에 핵심이 쓰는 것을 쓰이는 순서대로 둔다. 상수도 쓰는 함수의 아래에 둔다.

```tsx
import …;

export function TokenSection(…) {
  const computedValues = useComputedValuesFollowingColorScheme(…);
  return <table>…</table>; // PREVIEWS, CELL_STYLE을 쓴다
}

function useComputedValuesFollowingColorScheme(…) {} // readComputedValue를 쓴다

function readComputedValue(…) {}

const PREVIEWS = { … };
const CELL_STYLE = { … };
```

`function` 선언은 호이스팅되므로 정의보다 위에서 불러도 된다. `const`는 호이스팅되지 않지만, 함수가 불릴 때(렌더할 때 등) 읽으면 그때는 모듈 평가가 끝나 이미 정의돼 있다. 모듈 최상단에서 곧바로 읽는 `const`(다른 상수의 초기값, 모듈 수준 호출의 인자 등)만 읽는 곳보다 위에 둔다.

## 주석

주석에는 코드만 봐서는 알 수 없는 것(무엇을 하는지, 왜 이렇게 하는지)을 쓴다. 어디서 쓰는지, 누가 부르는지, 다른 코드가 무엇을 하는지(예: "이 경우는 다른 규칙이 알리므로 건너뛴다")는 쓰지 않는다. 그런 정보는 그 코드를 읽으면 알 수 있고, 그 코드가 바뀌어도 주석은 따라 바뀌지 않아 틀린 정보로 남는다.

```ts
// 쓰지 않는다
/** Style에 둘 수 있는 복합 토큰 타입. `check-style-type`과 `check-style-path`가 함께 쓴다 */

// 쓴다
/** Style에 둘 수 있는 복합 토큰 타입. 범주(경로의 첫 칸)도 같은 이름이다 */
```

## 테스트

테스트는 Vitest로 쓰고, 소스 옆에 `*.test.ts`로 둔다.

### 구조

`describe`로 대상(함수나 모듈 이름)을 묶고, `it` 하나에 동작 하나를 쓴다. `it` 본문은 `// given`, `// when`, `// then` 주석으로 나눈다.

- 입력을 호출 안에 바로 쓸 수 있으면 `// given, when` 한 줄로 합치고 입력을 변수로 빼지 않는다.
- 임시 폴더를 만드는 것처럼 준비 과정이 있으면 `// given`을 따로 둔다.
- 준비할 것이 전혀 없으면 `// given`을 생략한다.

```ts
describe(toTokenPath.name, () => {
  it("Figma 변수 이름의 /를 .로 바꾼다", () => {
    // given, when
    const path = toTokenPath("color/gray/950");

    // then
    expect(path).toBe("color.gray.950");
  });
});
```

`describe`로 묶는 대상이 함수나 클래스면, 이름을 문자열로 쓰지 않고 import한 대상의 `.name`을 쓴다. 함수 이름을 바꾸면 테스트 이름이 따라오고, 바꾸다 빠뜨리면 import에서 타입 에러로 드러난다. 이름을 여러 개 바꿀 때 문자열이 옛 이름으로 남지 않는다. 대상이 함수가 아닌 묶음(예: `"Primitive 블록"`, `"@gyeol-ui/tokens의 공개 토큰 목록"`)이면 문자열을 그대로 쓴다.

```ts
// 하지 않는다
describe("formatTheme", () => {});

// 한다
import { formatTheme } from "./format-theme.ts";

describe(formatTheme.name, () => {});
```

### helper와 입출력 문서

`.helper`에 둔 함수 중 입력을 받아 값을 돌려주는 순수 함수는 테스트를 쓴다. 테스트는 그 파일 옆에 `<파일>.test.ts`로 두고(예: `<모듈>.helper.test.ts`, `<모듈>.helper/format-pr-title.test.ts`) 입력과 출력을 그대로 보여 준다. 이 테스트는 함수가 무엇을 무엇으로 바꾸는지 보여 주는 문서다. 기대값은 코드로 계산하지 않고 손으로 쓴 결과를 적는다.

모듈 자체의 테스트(`<모듈>.test.ts`)는 공개 함수의 바깥 동작만 본다.

### 컴포넌트 테스트와 스토리

`react`의 컴포넌트에는 위 규칙에 더해 다음을 지킨다. 파일 위치는 "`react`의 Part 파일"을 따른다.

- 동작은 `<컴포넌트>.test.tsx`에서 Testing Library와 `user-event`로 테스트한다. 스토리를 `composeStories`로 가져오지 않고 테스트 안에서 직접 그린다. 스토리를 고쳐도 테스트가 깨지지 않고, 테스트에만 필요한 준비(rtl 감싸기, controlled 연결, 언마운트) 때문에 스토리가 늘지 않게 하려는 것이다.
- 해당 WAI-ARIA APG 패턴의 Keyboard Interaction 표에 있는 키를 빠짐없이 테스트하고, 표의 ARIA 속성과 State Attribute도 함께 확인한다. 방향이 있는 컴포넌트(Tabs, Menu)는 가로 ltr, 가로 rtl, 세로를 `describe.each`로 돌린다. 구현이 무엇 위에 있든(Base UI든 직접 구현이든) 사용자에게 약속하는 것은 gyeol-ui 컴포넌트의 동작이므로 같은 범위로 테스트한다. 표에 없는 동작은 컴포넌트 스펙에서 정한다.
- 모든 Part에 공용 conformance 검사를 붙인다. `packages/react/src/__test__/`의 함수를 각 `.test.tsx`에서 Part마다 부르고, ref 전달, 나머지 props를 DOM으로 넘기기, `className` 병합(문자열과 함수), `render` prop을 확인한다.
- 스토리는 사람이 보는 것만 둔다. `Default`(controls로 props를 바꿔 본다), `Variants`(Figma VARIANT 조합을 격자로 보여 준다), 상태나 사용 예를 하나씩 보여 주는 스토리(`Disabled`, `WithIcon` 등)이고, 이름은 PascalCase다. 어떤 상태와 사용 예를 둘지는 컴포넌트 스펙에서 정한다.
- 스토리 `play`는 상호작용을 거쳐야 보이는 상태(열린 Dialog, Menu, Tooltip)를 만들어 axe가 검사하게 할 때만 쓴다. `play` 안에서 `expect`로 검증하지 않는다.
- axe 규칙은 스토리마다 `parameters.a11y.config.rules`에 규칙 하나씩 `enabled: false`로 끄고, 끄는 이유를 주석으로 남긴다. `a11y.test: 'off'`로 스토리 전체를 검사에서 빼지 않는다.

### 컴포넌트 문서

`react`의 컴포넌트는 컴포넌트 폴더에 `<컴포넌트>.mdx`를 하나 둔다(예: `packages/react/src/button/Button.mdx`). 무엇을 어디에 적는지는 [아키텍처](./architecture.md)의 "컴포넌트 문서의 위치"를 따른다.

- 섹션은 이 순서로 쓴다. 컴포넌트마다 같은 모양이어서, 리뷰할 때 빠진 섹션이 바로 보이게 하려는 것이다.
  1. 한두 줄 소개
  2. import
  3. Part 구성: Part를 모두 조합한 코드 한 덩이
  4. 사용 예: 스토리마다 `<Canvas of={Stories.X} />`. 예제 코드는 MDX에 따로 쓰지 않고 스토리를 끼워 넣는다.
  5. API: Part마다 Base UI API 문서 링크, variant props 표(gyeol-ui가 더한 것만), State Attribute 표. Text/Heading처럼 Base UI를 감싸지 않는 Part는 props 표를 직접 쓴다.
  6. 접근성: 사용자가 직접 챙겨야 할 것(접근 가능한 이름 등)과 WAI-ARIA APG 패턴 링크. 키보드 표는 다시 적지 않는다. `.test.tsx`가 APG 표 전부를 검증한다.
- MDX와 README 컴포넌트 목록의 한 줄은 그 컴포넌트의 코드 티켓 PR에 함께 넣는다. 문서가 코드와 함께 merge되고, 리뷰어가 API와 문서를 한 번에 보게 하려는 것이다.

### 테스트 전용 함수

여러 테스트가 쓰는 준비·검사 함수(컴파일해 보기, 결과에서 규칙 찾기 등)는 테스트 파일 안에 두지 않고, 테스트하는 코드 옆의 `__test__/` 폴더에 파일로 뺀다. 테스트를 읽는 사람이 그 함수가 무엇을 받아 무엇을 돌려주는지 따로 확인할 수 있게 하려는 것이다.

- `__test__/`의 함수를 쓰는 테스트가 여러 폴더에 걸치면, `@shared`처럼 쓰는 곳들의 가장 가까운 공통 조상 폴더 아래 `__test__/`에 둔다. 예: `src/`와 `scripts/`가 함께 쓰는 fixture는 패키지 루트 `__test__/`.
- 함수가 무엇을 받아 무엇을 돌려주는지는 JSDoc의 `@example`에 입력과 출력으로 적는다. 테스트 전용 함수에는 따로 테스트를 쓰지 않으므로, 이 `@example`이 그 함수의 입출력 문서다. 파일이나 외부 도구를 쓰는 함수는 돌려주는 값과 함께 맡은 부수 효과(예: 임시 폴더를 테스트가 끝나면 지운다)도 적는다.
- `__test__/`는 배포하지 않는다. 배포 코드에서 import하지 않는다.
- fixture의 내용(개수, 이름 목록)을 테스트에 다시 적지 않는다. fixture는 다시 뜰 때만 바뀌므로, 손으로 적은 사본은 버그를 잡지 못하고 다시 뜰 때마다 고칠 일만 만든다. 동작을 확인하는 데 개수가 필요하면 fixture에서 직접 센다(예: `toHaveLength(Object.keys(files).length)`).
