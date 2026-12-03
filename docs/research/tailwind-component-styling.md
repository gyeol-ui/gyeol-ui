# 조사: Tailwind v4 컴포넌트 라이브러리의 스타일과 CSS 배포

이슈 [#132](https://github.com/gyeol-ui/gyeol-ui/issues/132), 지도 [#130](https://github.com/gyeol-ui/gyeol-ui/issues/130). 조사일 2026-12-01. 추천은 하지 않고 사실만 적는다.

표기:

- **[측정]** 이 조사에서 직접 설치하고 돌려 본 결과다. 환경: Node 26.12.1, esbuild 0.28.2, TypeScript 7.0.2, Prettier 3.10.1, Tailwind 4.3.5.
- **[출처]** 공식 문서, 태그를 고정한 소스, npm 메타데이터에서 확인했다.
- **[미확인]** 확인하지 못했거나 추론이다.

## 조사한 버전

| 패키지 | 버전 | 비고 |
|---|---|---|
| `class-variance-authority` | 0.7.1 (2024-11-26) | 의존성 `clsx ^2.1.1` |
| `cva` | 1.0.0-beta.12 (2026-09-17, `beta` 태그) | `latest` 태그는 `0.0.0`. README: "`cva@beta` is not covered by semver … Please consider using `class-variance-authority` until stable." |
| `tailwind-variants` | 4.1.0 | 의존성·peer 없음 |
| `tailwind-merge` | 3.7.2 | `tailwind-merge-2` 태그 2.6.2 |
| `cn` | 0.5.2 | shadcn-ui/cn. 의존성 없음 |
| `clsx` | 2.1.1 | |
| `prettier-plugin-tailwindcss` | 0.8.1 | |
| `oxlint` | 1.96.0 (이 저장소는 1.95.0) | |
| `eslint-plugin-better-tailwindcss` | 4.11.0 | peer `oxlint ^1.35.0` |
| `@heroui/react` / `@heroui/styles` | 3.2.8 | 태그 `v3.2.8` |
| `shadcn` | 4.23.1 | 태그 `shadcn@4.23.1` |
| `flowbite-react` | 0.12.17 | 태그 `flowbite-react@0.12.17` |
| `daisyui` | 5.8.3 | |
| `@mantine/core` | 9.8.3 | Tailwind를 쓰지 않는 비교 사례 |

## 1. variant와 size 표현

### 라이브러리별 사례 [출처]

- **shadcn/ui (`shadcn@4.23.1`)**: 복사해 쓰는 방식이고 `cva`(`class-variance-authority`)로 variant와 size를 적는다. [`new-york-v4/ui/button.tsx`](https://github.com/shadcn-ui/ui/blob/shadcn@4.23.1/apps/v4/registry/new-york-v4/ui/button.tsx)는 variant 값마다 Tailwind 유틸리티 문자열을 넣는다(`default: "bg-primary text-primary-foreground hover:bg-primary/90"`). 새 base 레지스트리 [`bases/base/ui/button.tsx`](https://github.com/shadcn-ui/ui/blob/shadcn@4.23.1/apps/v4/registry/bases/base/ui/button.tsx)는 variant 값에 `cn-button-variant-default` 같은 자리표시 클래스를 넣는다. `className`은 `cn(buttonVariants({ variant, size, className }))`로 넘긴다.
- **HeroUI v3 (`v3.2.8`)**: `tailwind-variants`의 `tv`를 쓰지만 variant 값은 유틸리티가 아니라 BEM 같은 의미 클래스다. [`button.styles`](https://github.com/heroui-inc/heroui/tree/v3.2.8/packages/styles)는 `base: "button"`, `variant: { primary: "button--primary", … }`, `size: { sm: "button--sm", … }`이고, 실제 스타일은 `components/button.css`에서 `.button { @apply relative isolate inline-flex h-10 … }`로 정의한다(설치한 `@heroui/styles@3.2.8`의 `dist/components/button.css`, `dist/components/button/button.styles.js`에서 확인).
- **Flowbite React (`0.12.17`)**: 테마 객체(컴포넌트별 클래스 맵)와 자체 `twMerge` 래퍼를 쓴다([`helpers/tailwind-merge.ts`](https://github.com/themesberg/flowbite-react/blob/flowbite-react@0.12.17/packages/ui/src/helpers/tailwind-merge.ts)).
- **daisyUI (`5.8.3`)**: JS가 없다. variant와 size는 CSS 클래스(`btn`, `btn-primary`, `btn-sm`)이고 사용자가 직접 이어 쓴다.

### 번들 크기 [측정]

esbuild로 각 진입점의 export 하나만 import해 `--bundle --minify --format=esm`으로 묶고 `gzip -9`로 쟀다. 측정 스크립트는 저장소에 두지 않았다.

| 진입점 | minified | gzip |
|---|---:|---:|
| `clsx` | 374 B | 242 B |
| `class-variance-authority` `cva` (clsx 포함) | 1,009 B | 551 B |
| `cva@beta` `cva` | 3,386 B | 1,637 B |
| `tailwind-variants/lite` `tv` (병합 없음) | 16,379 B | 5,733 B |
| `tailwind-variants` `tv` (병합 엔진 포함) | 45,325 B | 17,444 B |
| `tailwind-variants/config` `tv` (테이블 컴파일러 포함) | 80,365 B | 27,598 B |
| `tailwind-merge` `twMerge` | 28,719 B | 8,830 B |
| `tailwind-variants/merge` `twMerge` | 26,842 B | 10,979 B |
| `cn` `cn` | 26,630 B | 10,828 B |
| `cva` + `clsx` + `twMerge` (shadcn의 기존 조합) | 29,731 B | 9,270 B |

- `tailwind-merge` 문서는 "~7 kB minified and gzipped"라고 적는다([when-and-how-to-use-it.md](https://github.com/dcastil/tailwind-merge/blob/tailwind-merge@3.7.2/packages/tailwind-merge/docs/when-and-how-to-use-it.md)). 위 측정(8.8 kB)과 차이가 있다. 측정 방식(gzip 수준, 번들러) 차이로 보이나 원인은 [미확인].
- `cn` README는 "26 KB minified"라고 적는다. 측정과 같다.

### `tailwind-variants` v4의 변경 [출처]

[v3→v4 migration guide](https://github.com/heroui-inc/tailwind-variants/blob/v4.1.0/.docs/migrations/v3-to-v4.md):

- "`tailwind-merge` and `tailwindcss` are no longer peer dependencies. Conflict resolution ships in the default entry." 기본 진입점이 자체 병합 엔진과 미리 컴파일한 기본 테이블을 함께 낸다.
- 진입점: `tailwind-variants`(엔진+테이블+`tv`), `/merge`(엔진+테이블, `tv` 없음), `/config`(가장 큼, `twMergeConfig`가 필요할 때), `/lite`(`tv`만, 이어 붙이거나 주입한 `twMerge`를 호출).
- "Do not ship a second merger next to this package's default tables." `tailwind-merge`를 이미 쓰면 `/lite`에 `twMerge`를 주입하라고 적는다.
- `experimentalParseClassName`은 지원하지 않는다. "Unknown keys on `variants`, `compoundVariants`, `defaultVariants`, and unknown slot names fail at compile time."
- README 기능 목록에 "Tailwind CSS v4 support", "Slots support"가 있다.

### 타입 추론 [측정]

TypeScript 7.0.2 `strict`로 확인했다.

- `class-variance-authority`의 `VariantProps<typeof x>`와 `tailwind-variants`의 `VariantProps<typeof x>` 모두 variant 값의 유니언을 추론하고, 없는 값(`size: "xl"`)은 오류다.
- 둘 다 `true` 키 variant(`disabled: { true: "…" }`)를 `boolean`으로 받는다.
- 둘 다 `defaultVariants`의 없는 키(`sizee`)를 오류로 낸다. `cva`는 "Object literal may only specify known properties", `tv`는 "Type 'string' is not assignable to type 'never'"를 낸다.
- 직접 쓴 객체 맵은 `keyof typeof map`으로 키 유니언을 얻는다. compound variant나 기본값 처리는 직접 쓴다.
- `cva@beta`는 `defineConfig`로 `cx`(이어 붙이는 함수)를 바꿀 수 있고 그 함수의 입력 타입으로 작성 타입을 정한다(`dist/config-*.d.mts`의 주석). `cva/tools`의 `getSchema`는 variant 값과 기본값을 객체로 돌려준다(주석: "Use it to drive Storybook controls, prop tables").

### Tailwind v4 지원 [출처]

- `cva`/`class-variance-authority`는 문자열만 다루므로 Tailwind 버전과 무관하다. `cva@beta`는 `cva/tailwindcss`(`dist/tailwindcss.css`)로 v4 문법의 `@custom-variant base { @layer base { :where(&) { @slot; } } }`를 낸다.
- `tailwind-merge` 3.x README: "Supports Tailwind v4.0 up to v4.3 (if you use Tailwind v3, use tailwind-merge v2.6.0)".
- `cn` README: "`cn` supports Tailwind CSS v4, like tailwind-merge v3. On Tailwind v3, stay with tailwind-merge v2."

### `prettier-plugin-tailwindcss`가 인식하는가 [측정]

- README(0.8.1)는 기본으로 `class`, `className` 같은 속성과 `@apply`만 정렬한다고 적는다. 함수 호출 안의 문자열은 `tailwindFunctions`에 함수 이름을 적어야 정렬한다. v4에서는 `tailwindStylesheet`가 필수다([README](https://github.com/tailwindlabs/prettier-plugin-tailwindcss/blob/v0.8.1/README.md)).
- `"tailwindFunctions": ["cva", "tv", "cn"]`으로 돌리면 `cva("…", { variants: { size: { sm: "…" } }, compoundVariants: [{ class: "…" }] })`와 `tv({ base, variants })` 안의 중첩 문자열, 배열 안의 문자열까지 정렬했다.
- `tailwindFunctions` 없이 돌리면 `cva`/`tv` 안의 문자열은 그대로였다.
- 함수 인자가 아닌 일반 객체 맵(`const map = { sm: "text-sm px-2 flex" }`)은 `tailwindFunctions`가 있어도 정렬하지 않았다.

### oxlint가 인식하는가 [측정·출처]

- `oxlint 1.96.0 --rules` 목록에 Tailwind 규칙은 없다.
- `eslint-plugin-better-tailwindcss` 4.11.0은 "ESLint/Oxlint plugin"이고, 저장소의 oxlint 벤치 설정이 `jsPlugins: ["eslint-plugin-better-tailwindcss"]`로 쓴다([tests/bench/oxlint/oxlint.config.js](https://github.com/schoero/eslint-plugin-better-tailwindcss/blob/v4.11.0/tests/bench/oxlint/oxlint.config.js)). 기본 callee 선택자에 `cc`, `clb`, `clsx`, `cn`, `cnb`, `ctl`, `cva`, `cx`, `dcnb`, `objstr`, `tv`가 있다([src/options/callees](https://github.com/schoero/eslint-plugin-better-tailwindcss/tree/v4.11.0/src/options/callees)). 규칙에 `enforce-consistent-class-order`, `no-conflicting-classes`, `no-unknown-classes`, `no-restricted-classes` 등이 있다.
- oxlint JS 플러그인 문서: "JS plugins are currently in alpha, and remain under active development." 타입 정보가 필요한 규칙과 Svelte/Vue/Angular 같은 사용자 정의 파서는 아직 지원하지 않는다([oxc.rs](https://oxc.rs/docs/guide/usage/linter/js-plugins.html)).
- 이 저장소에서 실제로 `jsPlugins`로 돌려 보지는 않았다 [미확인].

## 2. 사용자 `className` 병합

### 사례 [출처]

| 라이브러리 | 방식 |
|---|---|
| shadcn/ui 4.23.1 | 레지스트리의 `lib/utils.ts`가 `export { cn } from "cn"`이다. 이전 템플릿은 `twMerge(clsx(inputs))`였고, `cn` README가 `npx shadcn@latest migrate cn`으로 바꾸라고 적는다. 즉 병합한다. |
| Flowbite React 0.12.17 | `tailwind-merge` v2와 v3를 별칭(`tailwind-merge-v2`, `tailwind-merge-v3`)으로 둘 다 의존하고, 설정의 Tailwind 버전(3/4)에 따라 `extendTailwindMerge`를 고른다. 병합한다. |
| HeroUI v3.2.8 | 병합하지 않고 이어 붙인다. [`packages/react/src/utils/compose.ts`](https://github.com/heroui-inc/heroui/blob/v3.2.8/packages/react/src/utils/compose.ts)의 `useResolvedClassName`이 `cx(styles, className)`(tailwind-variants의 `cx`, 병합 없음)를 쓴다. 기본 스타일은 의미 클래스(`.button`)이고 `@layer components`에 들어간다(아래 3절). |
| daisyUI 5.8.3 | JS가 없으므로 사용자가 클래스를 이어 쓴다. |

### 이어 붙이기만 하는 이유로 문서에 적힌 것 [출처]

- `tailwind-merge`의 [when-and-how-to-use-it.md](https://github.com/dcastil/tailwind-merge/blob/tailwind-merge@3.7.2/packages/tailwind-merge/docs/when-and-how-to-use-it.md) "Reasons not to use it": 번들 크기("relies on a large config (~5 kB out of the ~7 kB …)"), 공개 컴포넌트 사용자에게 너무 많은 자유("With tailwind-merge you give up full control over styling in your components"), 내부 스타일을 리팩터링하면 사용자 스타일이 깨진다는 점. "Think of tailwind-merge as an escape hatch rather than the primary tool to handle style variants." 같은 문서의 "Reasons to use it"은 여러 단계로 조합되는 디자인 시스템을 든다. 내부 클래스끼리만 합칠 때는 `twJoin`을 권한다.
- Tailwind 공식 문서 [Managing style conflicts](https://tailwindcss.com/docs/styling-with-utility-classes): 같은 속성의 두 클래스는 "the class that appears later in the stylesheet wins"이고, "Using component-based libraries like React or Vue, this often means exposing specific props for styling customizations instead of letting consumers add extra classes from outside of a component, since those styles will often conflict." 이 페이지는 `tailwind-merge`를 언급하지 않는다.
- Tailwind 공식 문서 [Adding component classes](https://tailwindcss.com/docs/adding-custom-styles): "Use the `components` layer for any more complicated classes you want to add to your project that you'd still like to be able to override with utility classes." HeroUI v3처럼 기본 스타일을 `components` 레이어의 의미 클래스로 두면 사용자의 유틸리티(`utilities` 레이어)가 cascade layer 순서로 이긴다. HeroUI 문서가 `cx`를 쓰는 이유를 직접 적은 곳은 찾지 못했다 [미확인].

### gyeol-ui 토큰 클래스의 병합 결과 [측정]

기본 설정의 `tailwind-merge` 3.7.2, `tailwind-variants` 4.1.0 `twMerge`, `cn` 0.5.2가 모두 같은 결과를 냈다.

| 입력 | 결과 |
|---|---|
| `text-fg-default text-sm` | 그대로 (색과 글자 크기를 구분) |
| `text-fg-default text-fg-muted` | `text-fg-muted` |
| `bg-bg-surface bg-alpha-90` | `bg-alpha-90` |
| `border-border-default border-border-strong` | `border-border-strong` |
| `border border-border-default` | 그대로 |
| `ring-offset-ring-offset ring-offset-2` | 그대로 |
| `p-4 p-2` | `p-2` |
| `rounded-md rounded-full` | `rounded-full` |

위 경우만 확인했다. 글자 크기·그림자 토큰이 생겨 이름이 `text-…`로 겹치는 경우는 확인하지 않았다 [미확인]. `tailwind-merge`는 클래스 모양으로 그룹을 추측하므로 기본값 밖의 이름은 설정(`extendTailwindMerge`)이 필요할 수 있다고 문서([limitations.md](https://github.com/dcastil/tailwind-merge/blob/tailwind-merge@3.7.2/packages/tailwind-merge/docs/limitations.md))가 적는다.

## 3. 빌드된 CSS 배포

### Tailwind 쪽 규칙 [출처]

- [Detecting classes in source files](https://tailwindcss.com/docs/detecting-classes-in-source-files): 자동 감지는 `.gitignore`의 파일과 `node_modules`를 건너뛴다. 외부 라이브러리는 `@source "../node_modules/@acmecorp/ui-lib";`로 등록하고, "This is especially useful when you need to scan an external library that is built with Tailwind". 그 밖에 `source(none)`, `@source not`, `@source inline("underline")`이 있다.
- [Preflight](https://tailwindcss.com/docs/preflight): `@import "tailwindcss";`는 `@layer theme, base, components, utilities;`와 `theme.css`/`preflight.css`/`utilities.css`를 각 레이어로 import한 것과 같다.
- [Adding custom styles](https://tailwindcss.com/docs/adding-custom-styles): `@utility`로 만든 유틸리티는 "automatically inserted into the `utilities` layer". `components` 레이어는 "a good place to put custom styles for any third-party components".
- 접두사: `@import "tailwindcss" prefix(tw);`는 클래스와 CSS 변수에 접두사를 붙인다(`.tw\:text-red-500`, `--tw-color-red-500`). `@import "tailwindcss" important;`는 모든 유틸리티를 `!important`로 만든다([styling-with-utility-classes](https://tailwindcss.com/docs/styling-with-utility-classes)).
- CSS cascade layer([MDN `@layer`](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer)): "Styles that are not defined in a layer always override styles declared in named and anonymous layers." 먼저 선언한 레이어가 가장 낮다. `!important`는 순서가 뒤집힌다. 2022-03부터 주요 브라우저가 지원한다("Baseline: Widely available").

### 라이브러리별 배포 방식 [출처·측정]

| 라이브러리 | 사용자 CSS | 패키지가 내는 CSS | Tailwind 없는 사용자 | 레이어 | 파일 단위 |
|---|---|---|---|---|---|
| shadcn/ui | 소스를 사용자 저장소에 복사하므로 사용자의 Tailwind가 자기 소스로 스캔한다 | 없음 | 해당 없음 | 사용자 몫 | 해당 없음 |
| HeroUI v3.2.8 | `@import "tailwindcss"; @import "@heroui/styles";`. Quick Start에 `@source`는 없다 | Tailwind 소스 CSS(`@apply` 포함, `dist/index.css`)와 Tailwind CLI로 미리 빌드한 `dist/heroui.min.css` | 문서는 Tailwind v4를 요구사항으로 적는다. `heroui.min.css`는 패키지에 있지만 문서에서 찾지 못했다 | `index.css`가 `@layer theme, base, components, utilities;`를 선언하고 컴포넌트 CSS를 `layer(components)`로 import | 컴포넌트별 `components/*.css`와 묶음 둘 다. 컴포넌트별로 쓸 때는 `utilities`, `variants`, 테마를 함께 import해야 한다(README: "Component CSS files are not self-contained") |
| Flowbite React 0.12.17 | CLI가 `@import "flowbite-react/plugin/tailwindcss";`와 `@source "…/.flowbite-react/class-list.json";`을 넣는다([setup-tailwind.ts](https://github.com/themesberg/flowbite-react/blob/flowbite-react@0.12.17/packages/ui/src/cli/commands/setup-tailwind.ts), [cli.mdx](https://github.com/themesberg/flowbite-react/blob/flowbite-react@0.12.17/apps/web/content/docs/getting-started/cli.mdx)). 쓰는 컴포넌트를 분석해 클래스 목록 JSON을 만들고 그 파일을 스캔시킨다 | 없음 | [미확인] | 사용자의 Tailwind 레이어 | 해당 없음 |
| daisyUI 5.8.3 | `@import "tailwindcss"; @plugin "daisyui";` ([install](https://daisyui.com/docs/install/)) | 미리 빌드한 `daisyui.css`와 부분 파일 | CDN `<link href=".../daisyui@5">` + `@tailwindcss/browser@4` 스크립트. 문서: "50kB compressed", 필요한 파일만 고르면 "11.9kB" ([cdn](https://daisyui.com/docs/cdn/)) | `daisyui.css` 안에 `@layer utilities`와 그 아래 중첩 레이어 `daisyui.l1.l2.l3` | 묶음과 `components/button.css` 같은 파일별 둘 다 |
| Mantine 9.8.3 (Tailwind 아님) | `@mantine/core/styles.css` 또는 `styles.layer.css` | 미리 빌드한 CSS | 해당 | `styles.layer.css`는 같은 스타일을 `@layer mantine`에 넣은 것. "you can still override Mantine styles with regular styles" ([mantine-styles](https://mantine.dev/styles/mantine-styles/)) | 묶음과 컴포넌트별 둘 다 |

크기 [측정]:

- `@heroui/styles@3.2.8` `dist/heroui.min.css`: 466,991 B, gzip 42,323 B. 첫 줄이 `/*! tailwindcss v4.3.5 …*/`이고 `@layer properties`부터 Tailwind 출력을 포함한다. 빌드 스크립트는 `npx @tailwindcss/cli -i ./dist/index.css -o dist/heroui.min.css --minify`다([build.mjs](https://github.com/heroui-inc/heroui/blob/v3.2.8/packages/styles/scripts/build.mjs)).
- `daisyui@5.8.3` `daisyui.css`: 1,182,543 B, gzip 66,319 B. `components/button.css`: 48,050 B.

### 이 저장소의 `@gyeol-ui/tailwind`와의 관계

현재 상태 [출처: 이 저장소]:

- `@gyeol-ui/tailwind`는 `dist/theme.css` 하나를 `style`/`default` 조건으로 낸다. 맨 앞에서 `@gyeol-ui/tokens/tokens.css`를 `@import`하고 `@theme inline`으로 유틸리티 값을 `var(--gyeol-*)`에 바로 넣는다. 토큰 범주(색, 간격, 모서리)의 Tailwind 기본값을 비운다(`packages/tailwind/README.md`, `docs/architecture.md` "Tailwind 테마").
- 사용자는 `@import "tailwindcss"; @import "@gyeol-ui/tailwind";` 두 줄로 쓴다. `tailwindcss`는 peer `^4`다.
- `architecture.md` "스타일과 토큰"은 이미 "배포할 때는 빌드된 CSS를 함께 내보내고, 색과 크기는 CSS 변수로 표현한다. Tailwind 사용자를 위해 `@theme` CSS도 제공한다"고 적는다.
- 이미 확인한 사실(architecture.md, Tailwind 4.3.5): `@tailwindcss/node`/`postcss`/`vite`는 패키지 CSS 안의 다른 패키지 CSS `@import`를 풀고, resolver는 `style` 조건을 본다.

위 사례를 이 조건에 맞춰 보면 성립하는 관계 [미확인: 추론, 컴파일해 보지 않음]:

- 컴포넌트가 `bg-bg-surface` 같은 토큰 유틸리티를 소스에 쓰고 사용자의 Tailwind가 `@source`로 패키지를 스캔하게 하면(Flowbite 방식), 사용자의 Tailwind에 `@gyeol-ui/tailwind` 테마가 있어야 그 클래스가 생성된다. 테마가 기본 팔레트와 간격을 비우므로 사용자 앱 전체도 그 제약을 받는다.
- 미리 빌드한 CSS를 내면(HeroUI `heroui.min.css`, daisyUI CDN 방식) 출력은 `var(--gyeol-*)`를 가리키므로 실행 시 `tokens.css`가 필요하다. 이 CSS를 사용자의 Tailwind와 함께 쓰면 같은 유틸리티 규칙이 두 번 생길 수 있고, 레이어 없이 내면 MDN 규칙대로 사용자의 레이어 안 유틸리티보다 항상 이긴다.
- 의미 클래스를 `@apply`로 정의한 CSS를 내면(HeroUI 방식) 사용자의 Tailwind가 그 CSS를 컴파일하므로 `@apply`가 쓰는 토큰 유틸리티가 그 컴파일에 있어야 한다. 의미 클래스를 `components` 레이어에 두면 사용자의 유틸리티 `className`이 병합 없이도 이긴다.
- Tailwind의 `prefix(…)`는 미리 빌드한 CSS의 클래스와 사용자 클래스가 겹치지 않게 하는 문서화된 방법이지만, gyeol-ui의 공개 CSS 변수는 이미 `--gyeol-*`이고 Tailwind 변수는 `@theme inline`이라 내보내지 않는다.

## 출처 목록

- Tailwind CSS 문서: [detecting-classes-in-source-files](https://tailwindcss.com/docs/detecting-classes-in-source-files), [preflight](https://tailwindcss.com/docs/preflight), [adding-custom-styles](https://tailwindcss.com/docs/adding-custom-styles), [styling-with-utility-classes](https://tailwindcss.com/docs/styling-with-utility-classes) (2026-12-01 열람)
- MDN [`@layer`](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer)
- tailwind-merge [`tailwind-merge@3.7.2` docs](https://github.com/dcastil/tailwind-merge/tree/tailwind-merge@3.7.2/packages/tailwind-merge/docs)
- tailwind-variants [`v4.1.0` migration v3→v4](https://github.com/heroui-inc/tailwind-variants/blob/v4.1.0/.docs/migrations/v3-to-v4.md), npm README
- cva: npm `cva@1.0.0-beta.12` 패키지 내용, `class-variance-authority@0.7.1` 메타데이터
- cn: npm `cn@0.5.2` README, [shadcn-ui/cn](https://github.com/shadcn-ui/cn)
- shadcn/ui [`shadcn@4.23.1`](https://github.com/shadcn-ui/ui/tree/shadcn@4.23.1)
- HeroUI [`v3.2.8`](https://github.com/heroui-inc/heroui/tree/v3.2.8), [Quick Start](https://heroui.com/docs/react/getting-started/quick-start), npm `@heroui/styles@3.2.8`·`@heroui/react@3.2.8` 패키지 내용
- Flowbite React [`flowbite-react@0.12.17`](https://github.com/themesberg/flowbite-react/tree/flowbite-react@0.12.17)
- daisyUI [install](https://daisyui.com/docs/install/), [cdn](https://daisyui.com/docs/cdn/), npm `daisyui@5.8.3` 패키지 내용
- Mantine [mantine-styles](https://mantine.dev/styles/mantine-styles/)
- prettier-plugin-tailwindcss [`v0.8.1` README](https://github.com/tailwindlabs/prettier-plugin-tailwindcss/blob/v0.8.1/README.md)
- eslint-plugin-better-tailwindcss [`v4.11.0`](https://github.com/schoero/eslint-plugin-better-tailwindcss/tree/v4.11.0), oxlint [JS plugins](https://oxc.rs/docs/guide/usage/linter/js-plugins.html)
