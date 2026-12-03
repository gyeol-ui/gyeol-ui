# @gyeol-ui/react

gyeol-ui의 React 컴포넌트 패키지입니다. 동작은 [Base UI](https://base-ui.com/)를 따르고, 스타일은 Tailwind CSS v4 클래스로 씁니다.

> 🚧 아직 배포하지 않았습니다. 첫 컴포넌트(Button)와 함께 `0.1.0`으로 배포합니다.

## 설치

```sh
npm install @gyeol-ui/react @gyeol-ui/tailwind tailwindcss react react-dom
```

peer는 아래와 같습니다. ESM만 제공합니다.

| peer | 범위 | 이유 |
|---|---|---|
| `react` | `>=18` | |
| `react-dom` | `>=18` | 컴포넌트가 감싸는 `@base-ui/react`가 요구합니다 |
| `@gyeol-ui/tailwind` | 배포할 때의 버전부터 같은 minor까지(`^0.x.y`) | 토큰 클래스(`bg-bg-surface`, `text-body-md`)를 만드는 테마입니다. 앱에 한 벌만 있어야 하므로 peer입니다 |
| `tailwindcss` | `^4` | 컴포넌트의 CSS는 앱의 Tailwind가 생성합니다 |

`@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`는 이 패키지와 함께 설치되므로 따로 설치하지 않습니다.

## Tailwind 설정

CSS 진입 파일에 세 줄을 이 순서로 넣습니다.

```css
@import "tailwindcss";
@import "@gyeol-ui/tailwind";
@import "@gyeol-ui/react/tailwind.css";
```

- `@gyeol-ui/tailwind`는 토큰 CSS 변수와 토큰 클래스를 만듭니다. 쓰는 법은 [`@gyeol-ui/tailwind` README](../tailwind/README.md)에 있습니다.
- `@gyeol-ui/react/tailwind.css`는 `@source "./dist";` 한 줄입니다. Tailwind의 자동 source 감지는 `node_modules`를 스캔하지 않으므로, 이 줄이 앱의 Tailwind에 컴포넌트 파일 위치를 알려 컴포넌트가 쓰는 클래스를 생성하게 합니다.
- 미리 빌드한 CSS는 없습니다. 컴포넌트 클래스는 앱의 Tailwind가 앱의 클래스와 함께 한 벌로 생성합니다.
- Tailwind의 `prefix()`는 지원하지 않습니다. 컴포넌트 안의 클래스 이름에 prefix가 없기 때문입니다.

### 컴포넌트 클래스가 생성되지 않을 때

빌드 도구가 `@gyeol-ui/react/tailwind.css`를 찾지 못하거나 컴포넌트 클래스가 생성되지 않으면, 세 번째 줄 대신 CSS 파일에서 `node_modules`의 `dist`까지 상대 경로로 `@source`를 적습니다.

```css
@import "tailwindcss";
@import "@gyeol-ui/tailwind";
@source "../node_modules/@gyeol-ui/react/dist";
```

경로는 이 CSS 파일 위치를 기준으로 씁니다. 위 예는 `src/app.css`에서 프로젝트 루트의 `node_modules`를 가리킵니다.

## 클래스 병합(`cn`)

컴포넌트는 `className`으로 받은 클래스를 컴포넌트 클래스 뒤에 `tailwind-merge`로 병합합니다. 그래서 `className="p-2"`가 컴포넌트의 겹치는 `p-4`를 지우고 이깁니다.

앱에서도 같은 규칙으로 클래스를 병합하려면 `@gyeol-ui/tailwind/tailwind-merge`의 `tailwindMergeConfig`를 `extendTailwindMerge`에 넘겨 자기 `cn`을 만듭니다. 기본 설정은 토큰 이름을 몰라서, 예를 들어 `text-body-md`(Text Style)를 글자색으로 오인해 `text-fg-default`를 지웁니다. 이 패키지는 `cn`을 내보내지 않습니다.

```sh
npm install clsx tailwind-merge
```

```ts
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import { tailwindMergeConfig } from "@gyeol-ui/tailwind/tailwind-merge";

const twMerge = extendTailwindMerge(tailwindMergeConfig);

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

cn("text-body-md", "text-fg-default"); // "text-body-md text-fg-default"
cn("shadow-raised", "shadow-modal"); // "shadow-modal"
```

## 컴포넌트

<!-- 컴포넌트를 만들 때 이름과 Storybook 문서 링크를 한 줄씩 더한다 -->

- [Button](https://gyeol-ui.github.io/gyeol-ui/?path=/docs/button--docs): 동작을 실행하는 버튼(`@gyeol-ui/react/button`)

## 개발

| 명령 | 하는 일 |
|---|---|
| `pnpm build` | `src/`를 tsdown으로 빌드해 `dist/`에 모듈마다 파일 하나로 내고, publint로 패키지 모양을 검사한다 |
| `pnpm lint` | oxlint로 검사한다 |
| `pnpm typecheck` | `tsdown.config.ts`, `vitest.config.ts`와 `src/`의 타입을 검사한다 |
| `pnpm test` | `*.test.ts`는 node에서, `*.test.tsx`는 Vitest 브라우저 모드(Playwright chromium)에서 테스트한다 |

- 처음 테스트하기 전에 chromium을 한 번 설치합니다: `pnpm --filter @gyeol-ui/react exec playwright install chromium`
- 모든 Part의 `.test.tsx`는 `src/__test__/describe-conformance.tsx`의 `describeConformance`를 Part마다 부릅니다. 규칙은 [코딩 규칙](../../docs/coding-standards.md)의 "컴포넌트 테스트와 스토리"에 있습니다.

- `exports`에는 컴포넌트 subpath를 하나씩 적습니다. 와일드카드(`"./*"`)는 쓰지 않습니다. 규칙은 [아키텍처](../../docs/architecture.md)의 "`react`의 export"에 있습니다.
- 폴더와 파일 배치는 [코딩 규칙](../../docs/coding-standards.md)의 "`react`의 Part 파일"을 따릅니다.
