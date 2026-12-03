# @gyeol-ui/tailwind

gyeol-ui의 Design Token을 Tailwind CSS v4 클래스로 쓰게 하는 테마 패키지입니다.

## 설치

Tailwind CSS v4(`tailwindcss` `^4`)가 필요합니다.

```sh
npm install @gyeol-ui/tailwind tailwindcss
```

`@gyeol-ui/tokens`는 이 패키지와 맞는 버전으로 함께 설치되므로 따로 설치하지 않습니다. 토큰의 TS 상수를 직접 import할 때만 `@gyeol-ui/tokens`를 함께 설치합니다.

## 사용법

CSS 진입 파일에서 Tailwind 다음에 import합니다.

```css
@import "tailwindcss";
@import "@gyeol-ui/tailwind";
```

이 두 줄로 토큰 CSS 변수(`--gyeol-*`)와 토큰 클래스를 함께 씁니다. `@gyeol-ui/tokens/tokens.css`는 이 패키지가 import하므로 따로 import하지 않습니다.

```html
<div class="bg-bg-surface text-fg-default border border-border-default p-4 rounded-md">
  …
</div>
```

### 글꼴(Pretendard) 불러오기

`<html>`의 글꼴은 `font.family.sans` 토큰(Figma 값 `Pretendard`)입니다. gyeol-ui는 글꼴 파일을 배포하지 않으므로, Pretendard는 앱에서 직접 불러옵니다. [`pretendard`](https://www.npmjs.com/package/pretendard) 패키지의 웹 글꼴 CSS를 쓰면 됩니다.

```sh
npm install pretendard
```

```ts
// 앱 진입 파일. 쓰는 글자만 받는 dynamic subset이다
import "pretendard/dist/web/static/pretendard-dynamic-subset.css";
```

Pretendard를 불러오지 않거나 아직 받는 중이면 시스템 글꼴로 보입니다. 토큰의 글꼴 값 뒤에 고정 폴백 스택(`system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`)이 붙어 있기 때문입니다. 위 CSS는 `font-display: swap`이라, 글꼴이 도착하면 Pretendard로 바뀝니다.

## 클래스 이름 규칙

클래스 이름은 Tailwind 유틸리티 접두어 뒤에 **토큰 이름을 그대로** 붙인 것입니다. Figma Dev Mode에서 본 변수 이름(`bg-surface`)으로 코드를 쓰고 찾을 수 있습니다. 이유는 [ADR-0005](../../docs/adr/0005-tailwind-utilities-keep-token-names.md)에 있습니다.

### 색: Role별로 쓸 수 있는 유틸리티가 정해져 있다

Semantic 색 토큰 이름의 첫 조각은 Role(색이 칠해지는 자리)입니다. 토큰은 자기 Role에 맞는 유틸리티에서만 클래스가 됩니다.

| Role | 토큰 예 | 클래스 | 값 |
|---|---|---|---|
| `bg` | `bg-surface` | `bg-bg-surface` | `background-color: var(--gyeol-bg-surface)` |
| `fg` | `fg-default` | `text-fg-default` | `color: var(--gyeol-fg-default)` |
| `border` | `border-default` | `border-border-default`, `divide-border-default` | `border-color: var(--gyeol-border-default)` |
| `outline` | `outline-focus` | `outline-outline-focus` | `outline-color: var(--gyeol-outline-focus)` |
| `alpha` 그룹 | `alpha.90` | `bg-alpha-90` | `background-color: var(--gyeol-alpha-90)` |

Role에 맞지 않는 조합(`text-bg-surface`, `bg-fg-default`)은 클래스가 없습니다. 배경색을 글자에 칠하는 실수를 막기 위해서입니다. `alpha` 그룹은 `bg-surface`의 투명도 단계이므로 배경에만 씁니다.

투명도 수식어(`bg-bg-surface/50`)는 `color-mix(in oklab, …)`로 나옵니다.

### 간격과 모서리

간격은 `spacing` 토큰의 단계 이름(4px의 배수)을, 모서리는 `radius` 토큰의 이름을 씁니다.

| 토큰 | 클래스 예 | 값 |
|---|---|---|
| `spacing.4` | `p-4`, `m-4`, `gap-4`, `w-4` | `var(--gyeol-spacing-4)` (16px) |
| `radius.md` | `rounded-md` | `border-radius: var(--gyeol-radius-md)` |

`p-0`처럼 `0`은 토큰이 아니지만 `0px`로 들어 있습니다.

### 테두리 두께

테두리 두께는 `border.width` 토큰의 이름을 씁니다. 같은 `border-` 접두어를 `border` Role 색과 나눠 씁니다. 두께는 `border-<이름>`, 색은 `border-<Role 색 이름>`입니다.

| 토큰 | 클래스 예 | 값 |
|---|---|---|
| `border.width.default` | `border-default`, `border-x-default`, `border-t-default`, `divide-y-default` | `border-width: var(--gyeol-border-width-default)` (`border-style`도 함께 켭니다) |
| `border-default` (색) | `border-border-default` | `border-color: var(--gyeol-border-default)` |

```html
<div class="border-default border-border-default">…</div>
```

`border`, `border-2`, `border-0`처럼 값 없이 또는 숫자로 생기는 클래스는 Tailwind 동작상 남아 있지만 토큰 밖의 값이므로 쓰지 마세요.

### 포커스 링

포커스 링은 굵기(`outline.width`), 링과 요소 사이의 틈(`outline.offset`), 색(`outline` Role) 세 토큰을 같은 이름으로 함께 씁니다. 틈은 투명하므로 틈의 색은 없습니다.

| 토큰 | 클래스 | 값 |
|---|---|---|
| `outline.width.focus` | `outline-focus` | `outline-width: var(--gyeol-outline-width-focus)` (`outline-style`도 함께 켭니다) |
| `outline.offset.focus` | `outline-offset-focus` | `outline-offset: var(--gyeol-outline-offset-focus)` |
| `outline-focus` | `outline-outline-focus` | `outline-color: var(--gyeol-outline-focus)` |

```html
<button class="focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-outline-focus">…</button>
```

`outline-2`, `outline-offset-2`처럼 숫자로 생기는 클래스는 Tailwind 동작상 남아 있지만 토큰 밖의 값이므로 쓰지 마세요.

### 글자

글자는 Figma의 Text Style 단위로 씁니다. 클래스 하나가 크기, 줄 높이, 자간, 굵기를 함께 설정합니다.

| 토큰 | 클래스 | 값 |
|---|---|---|
| `typography.body.md` (Figma Text Style `body/md`) | `text-body-md` | `font-size`, `line-height`, `letter-spacing`, `font-weight`가 모두 `var(--gyeol-typography-body-md-…)` |
| `font.family.sans` | `font-sans` | `font-family: var(--gyeol-font-family-sans)` |

- `text-body-md`와 `text-fg-default`처럼 Text Style과 글자색을 함께 씁니다.
- `<html>`에는 `font.family.sans`가 자동으로 적용됩니다(Tailwind Preflight의 `--default-font-family`). 그래서 보통은 `font-sans`를 붙이지 않습니다.
- Text Style이 가리키는 글자 Primitive(`font.size`, `font.weight`, `font.line-height`, `font.letter-spacing`)는 클래스가 없습니다. Figma에 없는 조합이 생기지 않게 하려는 것입니다. CSS 변수(`--gyeol-font-*`)는 그대로 씁니다.

### 그림자

그림자는 Figma의 Effect Style 단위로 씁니다.

| 토큰 | 클래스 | 값 |
|---|---|---|
| `shadow.raised` (Figma Effect Style `raised`) | `shadow-raised` | `--tw-shadow: var(--gyeol-shadow-raised)` |

- 그림자 색은 Semantic `shadow` Role(`shadow-default`)이라 Color Scheme을 따릅니다. `dark:`로 그림자를 따로 바꾸지 않아도 됩니다.
- `shadow` Role 색과 Effect Style이 가리키는 그림자 Primitive(`shadow.offset-y`, `shadow.blur` 등)는 클래스가 없습니다. CSS 변수(`--gyeol-shadow-*`)는 그대로 씁니다.

### 모션

시간은 `motion.duration`, 속도 곡선은 `motion.easing` 토큰의 이름을 씁니다.

| 토큰 | 클래스 | 값 |
|---|---|---|
| `motion.duration.fast` | `duration-fast` | `transition-duration: var(--gyeol-motion-duration-fast)` |
| `motion.easing.standard` | `ease-standard` | `transition-timing-function: var(--gyeol-motion-easing-standard)` |

```html
<button class="bg-bg-accent transition-colors duration-fast ease-standard hover:bg-bg-subtle">…</button>
```

- `transition`, `transition-colors` 같은 클래스는 `duration-*`, `ease-*`를 붙이지 않아도 `motion.duration.normal`과 `motion.easing.standard`로 움직입니다(Tailwind의 `--default-transition-duration`, `--default-transition-timing-function`).
- `duration-150`처럼 숫자로 생기는 클래스는 Tailwind 동작상 남아 있지만 토큰 밖의 값이므로 쓰지 마세요.

## `dark:`

Semantic 색 토큰은 Color Scheme에 따라 값이 바뀌므로, 토큰 클래스만 쓰면 `dark:` 없이도 dark에서 맞는 색이 나옵니다. 토큰 밖의 스타일을 Color Scheme에 따라 바꿀 때 `dark:`를 씁니다.

`dark:`는 토큰의 Color Scheme 규칙과 같은 조건에서 켜집니다. 그래서 토큰 색과 `dark:` 스타일이 엇갈리지 않습니다.

| `<html>`의 `data-color-scheme` | OS가 light | OS가 dark |
|---|---|---|
| 없음 | 꺼짐 | 켜짐 |
| `"light"` | 꺼짐 | 꺼짐 |
| `"dark"` | 켜짐 | 켜짐 |

```html
<html data-color-scheme="dark">
  …
  <img class="opacity-100 dark:opacity-80" … />
</html>
```

- 속성은 `<html>`에서만 봅니다. 페이지 일부에 `data-color-scheme`을 달아 Color Scheme을 바꾸는 것은 지원하지 않습니다.
- Tailwind 기본 `dark:`는 `prefers-color-scheme`만 보므로, 이 패키지가 `@custom-variant dark`로 다시 정의합니다. 조건을 `:where()`로 감싸서 `dark:` 클래스의 명시도는 클래스 하나와 같습니다.

## 토큰 밖의 값은 없습니다

토큰이 있는 범주(색, 간격, 모서리, 테두리 두께, 글자, 그림자, 모션)에서는 Tailwind 기본값을 비웠습니다. 디자인 언어 밖의 값을 실수로 쓰지 않게 하려는 것입니다.

- 기본 팔레트 색이 없습니다: `bg-red-500`, `bg-white`, `text-black` 등.
- 토큰에 없는 간격 단계가 없습니다: `spacing.5` 토큰이 없으므로 `p-5`도 없습니다.
- 토큰에 없는 모서리가 없습니다: `rounded-lg` 등.
- Tailwind 기본 글자 크기, 글꼴, 굵기, 줄 높이, 자간이 없습니다: `text-sm`, `font-serif`, `font-bold`, `leading-tight`, `tracking-tight` 등. Text Style 클래스(`text-body-md`)를 씁니다.
- Tailwind 기본 그림자와 이웃 그림자가 없습니다: `shadow-md`, `inset-shadow-sm`, `drop-shadow-md`, `text-shadow-sm` 등. Effect Style 클래스(`shadow-raised`)를 씁니다.
- Tailwind 기본 easing과 애니메이션이 없습니다: `ease-in`, `ease-out`, `ease-in-out`, `animate-spin`, `animate-pulse` 등. easing은 모션 토큰 클래스(`ease-standard`, `ease-enter`, `ease-exit`)를 씁니다. 애니메이션은 토큰이 없으므로 필요하면 컴포넌트에서 정합니다.
- `ring-offset-*` 색 클래스가 없습니다: 포커스 링은 `outline`으로 그리고 링과 요소 사이의 틈은 투명하므로 틈의 색이 필요 없습니다. `ring-offset-ring-offset` 대신 [포커스 링](#포커스-링)의 `outline-offset-focus`를 씁니다.

이런 클래스를 쓰면 Tailwind가 CSS를 만들지 않으므로 스타일이 적용되지 않습니다. 필요한 값이 없으면 Figma에 토큰을 추가하도록 디자이너와 이야기하세요.

다음은 Tailwind 동작상 남아 있습니다. 나중에 lint 규칙으로 막는 것을 검토합니다.

- 임의값: `p-[13px]`, `bg-[#fff]`
- 키워드: `bg-transparent`, `bg-current`, `w-full`, `p-px`

breakpoint는 아직 토큰이 없어 Tailwind 기본값을 그대로 씁니다.

## `tailwind-merge`

컴포넌트처럼 클래스 문자열을 `tailwind-merge`로 병합할 때는 이 패키지의 설정 객체를 `extendTailwindMerge`에 넘깁니다. 기본 설정은 토큰 이름을 몰라서 `text-body-md`를 글자색으로 오인하고 `text-fg-default`를 지우며, `shadow-raised`를 그림자 색으로 오인해 `shadow-none`과 함께 남깁니다. 테두리 두께 `border-default`와 포커스 링의 `outline-focus`(굵기), `outline-offset-focus`(틈)도 색으로 오인해 `border-border-default`, `outline-outline-focus`와 함께 쓰면 지웁니다.

```ts
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import { tailwindMergeConfig } from "@gyeol-ui/tailwind/tailwind-merge";

const twMerge = extendTailwindMerge(tailwindMergeConfig);

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

cn("text-body-md text-fg-muted"); // "text-body-md text-fg-muted"
cn("text-body-md", "text-body-sm"); // "text-body-sm"
cn("duration-fast", "duration-slow"); // "duration-slow"
cn("shadow-raised", "shadow-modal"); // "shadow-modal"
cn("border-default border-border-default"); // "border-default border-border-default"
cn("outline-focus outline-offset-focus outline-outline-focus"); // "outline-focus outline-offset-focus outline-outline-focus"
```

설정에는 Text Style(`text-*`), 글꼴(`font-*`), easing(`ease-*`), Effect Style(`shadow-*`), duration(`duration-*`), 테두리 두께(`border-default`, `border-t-default`, `divide-y-default` 등), outline 굵기(`outline-focus` 등), outline 틈(`outline-offset-focus` 등) 토큰 이름이 들어 있습니다. 색, 간격, 모서리는 기본 설정이 아무 이름이나 받으므로 넣지 않습니다.

설정은 토큰과 함께 생성되는 평범한 객체라서, 이 패키지는 `tailwind-merge`에 의존하지 않습니다. `tailwind-merge` 3을 직접 설치합니다.

## 개발

저장소 루트에서 의존성을 설치한 뒤 이 폴더에서 실행합니다. `@gyeol-ui/tokens`의 빌드 결과를 읽으므로, 저장소 루트의 `pnpm build`나 `pnpm test`처럼 turbo로 실행하면 tokens가 먼저 빌드됩니다.

| 명령 | 하는 일 |
|---|---|
| `pnpm build` | `@gyeol-ui/tokens/tokens.json`(공개 토큰 목록)으로 `dist/theme.css`와 `tailwind-merge` 설정(`dist/tailwind-merge.js`, `.d.ts`)을 만들고 publint로 패키지 모양을 검사한다 |
| `pnpm lint` | oxlint로 코드를 검사한다 |
| `pnpm test` | Vitest로 테스트를 실행한다 |
| `pnpm typecheck` | `tsc`로 타입을 검사한다 |

`dist/theme.css`는 손으로 쓰지 않고 생성합니다. 토큰이 바뀌면 다시 빌드하는 것만으로 클래스가 따라옵니다.

- 테마 텍스트를 쓰는 함수는 [`scripts/build.helper/format-theme.ts`](./scripts/build.helper/format-theme.ts)의 `formatTheme(공개 토큰 목록)`입니다. 대응을 정할 수 없는 토큰(표에 없는 Role이나 범주)이 있으면 그 토큰 경로를 모두 담아 실패합니다.
- Role·범주와 Tailwind namespace의 대응은 [`scripts/build.helper/format-theme.helper.ts`](./scripts/build.helper/format-theme.helper.ts)에만 있습니다. 토큰 하나가 어떤 `@theme` 변수가 되는지는 [`scripts/build.helper/format-theme.helper.test.ts`](./scripts/build.helper/format-theme.helper.test.ts)에서 볼 수 있습니다.
- `tailwind-merge` 설정은 [`scripts/build.helper/to-tailwind-merge-config.ts`](./scripts/build.helper/to-tailwind-merge-config.ts)의 `toTailwindMergeConfig(공개 토큰 목록)`이 만듭니다. 테스트는 이 설정으로 실제 `extendTailwindMerge`를 만들어 병합 결과를 확인합니다.
- [`scripts/build.ts`](./scripts/build.ts)가 두 함수를 실제 공개 토큰 목록으로 실행해 `dist/`에 씁니다.
- 테스트([`scripts/build.helper/format-theme.test.ts`](./scripts/build.helper/format-theme.test.ts))는 생성된 텍스트를 비교하지 않고, [`entry.css`](./entry.css)(배포하지 않는 진입 CSS, 위의 import 두 줄)와 함께 `@tailwindcss/node`로 컴파일해 어떤 클래스가 어떤 CSS로 나오는지 확인합니다. 실제 공개 토큰 목록의 모든 토큰도 확인하므로, Tailwind를 올렸을 때 Role별 namespace 동작이 깨지면 테스트가 실패합니다.
- 컴파일하는 함수(`compileClasses`)와 결과 CSS에서 클래스의 규칙을 찾는 함수(`findRules`, `findDeclarations`)는 [`scripts/build.helper/__test__/`](./scripts/build.helper/__test__/)에 있고, 각각 무엇을 받아 무엇을 돌려주는지 JSDoc의 `@example`에서 볼 수 있습니다.
