# 아키텍처

gyeol-ui를 어떻게 만들고, 검증하고, 내보내는지에 대한 현재 규칙이다. 어디로 가는지는 [로드맵](./roadmap.md)을, 용어는 [GLOSSARY.md](../GLOSSARY.md)를 따른다.

- 구조와 도구의 규칙은 이 문서 한 곳에 적는다. Phase를 시작할 때 정한 Phase 전체 규칙도 여기에 더한다. 함수 인자 같은 코드 작성 규칙은 [코딩 규칙](./coding-standards.md)에 적는다.
- 되돌리기 어렵고, 맥락 없이는 의아하고, 실제 trade-off가 있었던 결정은 이유를 [ADR](./adr/)로 남기고 여기서 링크한다.
- 결정의 근거가 된 사실은 그 결정 바로 아래 "확인한 사실"에 확인 시점과 함께 적는다. 사실이 바뀌면 바로 위의 규칙을 다시 본다.

## 구조

```
packages/
  tokens/          # DTCG JSON + Style Dictionary 빌드 → CSS 변수, TS 상수
  tailwind/        # Tailwind v4 @theme CSS
  react/           # 컴포넌트 + 사용자의 Tailwind가 스캔할 `@source` CSS (스토리, 테스트는 컴포넌트 옆에 둔다)
  icons/           # Figma에서 내보낸 원본 SVG → Icon 컴포넌트(React) 생성과 빌드
  figma-export/    # Figma에서 내보낸 파일을 읽고, 검증하고, 비교하는 함수와 동기화 workflow 스크립트 (private)
  figma-plugin/    # 토큰·아이콘 내보내기와 동기화 시작 (private)
  eslint-plugin/   # (나중에) 사용 규칙과 deprecation 경고
apps/
  storybook/       # Storybook 설정과 앱. 모든 패키지의 *.stories.tsx를 모은다
  docs/            # (나중에) 문서 사이트
  example/         # 가상 서비스 예제 앱 (웹뷰 안의 예약 플로우 등)
tools/
  adoption/        # (나중에) 도입률 측정 CLI
```

- 모노레포는 pnpm과 Turborepo로 구성한다.
- `react`와 `icons` 빌드에서는 `*.stories.tsx`를 제외한다.
- 패키지 의존 방향은 `tokens` → `tailwind` → `react`와 `icons` → `react`다. `icons`는 다른 gyeol-ui 배포 패키지에 의존하지 않는다. Icon만 바뀌어도 `tokens`나 `tailwind`의 버전이 오르지 않게 하려는 것이다. `react`는 컴포넌트 안에서 쓰는 Icon을 `icons`에서 가져와(`dependencies`) Figma 컴포넌트와 같은 원본을 쓴다. `figma-export`는 다른 패키지에 의존하지 않고, `tokens`와 `icons`(둘 다 빌드할 때만, `devDependencies`), `figma-plugin`이 `figma-export`에 의존한다. 내부 의존은 `workspace:*`로 선언한다. `react`의 `icons` 의존만 `workspace:^`로 둔다. Icon 컴포넌트의 API만 맞으면 되고, 사용자가 `icons`를 함께 쓸 때 한 벌을 공유하게 하려는 것이다. 내부 의존은 소스가 아니라 빌드 결과(`dist`)를 참조한다. 순서는 turbo의 `dependsOn: ["^build"]`로 보장하고 TS `paths` 별칭은 쓰지 않는다.
- 공용 설정은 루트 파일(`tsconfig.base.json`, 루트 oxlint 설정)로 두고, 설정 전용 내부 패키지는 만들지 않는다.
- `eslint-plugin`은 gyeol-ui 사용자를 위한 패키지다. 이 저장소는 oxlint를 쓰므로 규칙 단위 테스트와 `apps/example`에서 검증한다.

## 도구

- Node 26(Active LTS), pnpm 12, Turborepo 2, TypeScript 7을 쓴다. Node는 `.node-version`, pnpm은 `packageManager` 필드로 고정한다.
- lint는 oxlint, format은 Prettier를 쓴다.
  - oxlint는 `correctness`와 `suspicious` 범주를 error로 두고 타입 인식 lint를 켠다. 나머지 범주는 끄고, 필요한 규칙만 골라 error로 켠다. warn 단계는 두지 않는다.
  - `react`와 `jsx-a11y` 플러그인은 루트 설정의 `overrides`로 `packages/react/**`에만 켠다. 규칙은 `correctness`와 `suspicious` 범주에 들어가는 것을 쓴다. `icons`, `figma-plugin`, `apps/storybook`의 JSX에는 켜지 않는다.
    - `react/exhaustive-deps`는 `correctness`에 들어 있어 그대로 쓰고, `react/rules-of-hooks`는 `pedantic`이라 직접 error로 켠다.
    - `react/react-in-jsx-scope`(`suspicious`)는 끈다. JSX마다 `React`를 import하라는 옛 JSX 변환의 규칙이고, `react`는 `"jsx": "react-jsx"`(자동 런타임)를 쓰기 때문이다.
  - Prettier의 `prettier-plugin-tailwindcss`는 Prettier `overrides`로 `packages/react/**`에만 건다. `tailwindStylesheet`는 `@gyeol-ui/tailwind`의 배포하지 않는 진입 CSS(`packages/tailwind/entry.css`)이고, `tailwindFunctions`는 `["cva", "cn"]`이다.
    - 플러그인이 테마를 읽을 수 있게 turbo의 `format:check`는 `@gyeol-ui/tailwind#build`에 의존하고, pre-commit hook은 lint-staged 전에 tailwind를 빌드한다.
- TypeScript는 `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `isolatedDeclarations`를 켠다.
- TS 패키지 빌드는 tsdown으로 통일한다. `tokens`의 주 빌드는 Style Dictionary 스크립트다.
- 배포 패키지는 ESM만 내보낸다.
- pre-commit hook(husky, lint-staged)은 staged 파일에 Prettier와 oxlint만 돌린다(그 전에 Prettier 플러그인을 위해 tailwind를 빌드한다). typecheck와 test는 CI에서만 돌린다.
- CI는 GitHub Actions 워크플로 하나에서 lint, format 검사, typecheck, test, build를 turbo로 실행한다. turbo 원격 캐시는 쓰지 않는다. PR 제목 형식은 별도 워크플로에서 검사해, 제목만 고쳤을 때 전체 검사를 다시 돌리지 않는다. Storybook의 GitHub Pages 배포도 검사와 분리된 별도 워크플로에서 한다.

확인한 사실(2026-11):

- oxlint(1.94)의 타입 인식 lint는 TypeScript 7 이상이 필요하다. TypeScript 7(Go 네이티브 컴파일러)이 `latest`다.
- oxlint(1.94.0)의 타입 인식 lint는 `oxlint-tsgolint`(7.0.2007)를 설치하고 설정의 `options.typeAware`를 켜면 TypeScript 7.0.2에서 동작한다. 처리하지 않은 Promise가 `typescript/no-floating-promises` error로 잡히는 것을 확인했다.
- tsup은 유지보수가 중단되었고, tsup과 Vite 문서 모두 tsdown(0.23)을 권한다.
- tsdown(0.23.7)의 타입 선언 생성은 TypeScript 7.0.2에서 동작한다. `isolatedDeclarations`를 켜면 TypeScript 컴파일러를 거치지 않는 빠른 경로로 만들고, 끄면 TypeScript 7로 만든다. 두 경로 모두 확인했다.

확인한 사실(2026-12):

- oxlint(1.95.0)의 `overrides`에서 `plugins`는 기본 플러그인(`typescript`, `unicorn`, `oxc`)을 바꾸지 않고 더한다. `files` glob은 루트 설정 기준이라 패키지 폴더에서 `oxlint`를 실행해도, 루트에서 경로를 넘겨도 같게 걸린다(조건문 안의 hook을 `packages/react`에서는 잡고 `packages/icons`에서는 잡지 않는 것으로 확인).
- oxlint(1.95.0)의 `react` 플러그인에는 React Compiler에서 온 규칙도 있다. 조건문 안의 hook은 `react/hooks`(`suspicious`)와 `react/rules-of-hooks`가, 빠진 effect 의존성은 `react/exhaustive-effect-dependencies`(`suspicious`)와 `react/exhaustive-deps`가 함께 error로 낸다.
- `prettier-plugin-tailwindcss`(0.8.1)는 `tailwindStylesheet`가 `@import`하는 `@gyeol-ui/tailwind`의 `dist`가 없으면 Prettier를 실패시킨다. 플러그인을 `overrides`로 `packages/react/**`에만 걸면 다른 경로의 파일은 빌드 없이 통과한다. `pnpm exec prettier`나 에디터처럼 turbo를 거치지 않으면 빌드 전에는 `packages/react`의 파일에서 실패한다. 빌드한 뒤에는 `cn`, `cva` 인자의 토큰 클래스(`bg-bg-surface`, `text-body-md`)도 Tailwind 기본 클래스 사이에 정렬되고, 두 함수 밖의 문자열은 그대로 둔다.

## 스타일과 토큰

- 컴포넌트는 Tailwind v4 유틸리티로 스타일링하고, 컴포넌트 CSS는 사용자의 Tailwind가 생성한다. 미리 빌드한 CSS는 내보내지 않으므로 `@gyeol-ui/react`를 쓰려면 Tailwind v4와 `@gyeol-ui/tailwind`가 필요하다([ADR-0010](./adr/0010-tailwind-only-user-generates-component-css.md), 아래 "컴포넌트 스타일"). 색과 크기는 CSS 변수(`--gyeol-*`)로 표현하고, Tailwind를 쓰지 않는 사용자에게는 토큰(`@gyeol-ui/tokens`)만 제공한다.
- Theme(브랜드별 토큰 세트)은 지원하지 않는다. Color Scheme(light/dark)만 지원한다 ([ADR-0004](./adr/0004-no-theme-two-token-collections.md)).
- Token은 Primitive → Semantic → Component 계층이다. Component Token은 Semantic만으로 표현할 수 없을 때만 만든다.
- Figma Variables collection 구성:
  - `Primitive`: mode 1개. 실제 값만 둔다 (색 이름, 간격, 모서리, 글자, 그림자 필드, 포커스 링, 모션)
  - `Semantic`: mode = Color Scheme. 칸은 Primitive나 같은 collection의 다른 Semantic Token을 가리킨다. Color Scheme에 따라 바뀌는 것만 둔다
  - `Component`: 필요할 때만 만든다
- 여러 값을 묶는 타이포그래피와 그림자는 Figma Text Style과 Effect Style로 만든다. Figma 변수에는 복합 타입이 없기 때문이다. Style의 필드는 모두 변수에 바인딩한다. 글자 필드는 Primitive를, 그림자 색은 Semantic `shadow` Role을 가리킨다 ([ADR-0012](./adr/0012-plugin-exports-styles-as-composite-tokens.md)).
  - Text Style에서 바인딩하는 필드는 `fontFamily`(STRING), `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`(FLOAT) 다섯 개다. 굵기는 `fontWeight` 숫자 변수로만 바인딩하고 `fontStyle`(STRING)은 바인딩하지 않는다. Figma UI의 굵기 입력란은 둘 중 어느 쪽 바인딩이든 받지만, 스타일 이름은 글꼴마다 달라서(`SemiBold`, `Semi Bold`) CSS 값으로 바꿀 수 없기 때문이다. `paragraphSpacing`과 `paragraphIndent`는 0으로 두고 내보내지 않는다.
  - 글꼴은 `font.family.sans`(Pretendard) 하나이고, 모든 Text Style이 이 변수를 가리킨다. gyeol-ui는 글꼴 파일을 배포하지 않는다. 사용자가 불러오고, README에 `pretendard` 패키지로 불러오는 방법을 적는다.
  - Effect Style은 그림자를 여러 겹 둘 수 있다(DTCG `shadow` 배열). inner shadow는 쓰지 않는다.
- Phase 1의 토큰 범주는 색, 간격, 모서리, 테두리 두께, 타이포그래피, 그림자, 포커스 링, 모션이다. 다른 범주(z-index, opacity, breakpoint 등)는 필요해질 때 아래 "토큰 범주를 더하는 절차"로 더한다. control 높이 같은 크기는 새 범주 없이 `spacing`에 더한다.
- 토큰 파일은 Figma 기본 DTCG export가 내는 형식 그대로 두고 Style Dictionary로 빌드한다 ([ADR-0006](./adr/0006-figma-native-dtcg-as-token-source.md)). collection의 mode 하나를 파일 하나로 두고(`packages/tokens/tokens/Primitive/default.tokens.json`, `Semantic/light.tokens.json`, `Semantic/dark.tokens.json`), Color Scheme마다 따로 빌드한다.
  - 예외로 Text Style과 Effect Style은 기본 export가 내보내지 않으므로, 플러그인이 DTCG 표준 복합 토큰(`typography`, `shadow`)으로 `Style/default.tokens.json`에 내보낸다. 필드는 변수를 가리키는 DTCG 참조(`{font.size.md}`)다. 이 파일은 플러그인으로만 바꿀 수 있다 ([ADR-0012](./adr/0012-plugin-exports-styles-as-composite-tokens.md)).
    - `lineHeight`는 DTCG 표준과 다르다. 표준은 글자 크기의 배수(단위 없는 숫자)인데, 이 파일은 px Primitive를 가리키는 참조(`{font.line-height.md}`)를 적는다. Figma의 줄 높이 변수가 px이고, 이 파일은 우리 빌드만 읽기 때문이다.
  - 토큰 JSON은 손으로 편집하지 않는다. 플러그인이 연 PR이나 Figma 기본 export로만 바꾼다.
  - 빌드는 먼저 `com.figma.*` 확장을 읽어 원본을 Style Dictionary 입력으로 바꾼다. `com.figma.aliasData`는 참조로, `com.figma.composedColor`는 Composed Color로 바꾸고, `number`는 px dimension으로 바꾼다. 경로의 범주를 보고 `font.weight`만 단위 없는 숫자로 둔다. 글자 크기, 줄 높이, 자간도 px다(웹뷰 폰트 스케일 대응은 Phase 3에서 다시 본다). `duration`(TIMING)은 ms로, `easing`(EASING)은 CSS 문자열 그대로, `string`(글꼴 이름)은 `fontFamily`로 출력한다. Figma 변수에는 글꼴 이름 하나만 있으므로 빌드가 정해진 폴백 스택(`system-ui, -apple-system, …, sans-serif`)을 뒤에 붙인다.
  - Figma 형식을 읽고 검사하는 함수는 Node API에 의존하지 않는 순수 함수로 두고, 배포하지 않는 private 패키지 `@gyeol-ui/figma-export`에 둔다. 빌드, 플러그인, 동기화 workflow가 이 함수를 함께 쓴다. tokens의 공개 API로 두면 토큰 값과 상관없이 tokens의 버전이 오르기 때문이다([ADR-0008](./adr/0008-figma-export-private-package.md)). 이 패키지는 release-please 대상이 아니다.
- 토큰 빌드는 아래 규칙을 검사하고, 어기면 실패한다.
  - 디렉터리와 파일은 정확히 `Primitive/default`, `Semantic/light`, `Semantic/dark`, `Style/default` 네 개다. 다른 collection이나 mode가 있으면 실패한다.
  - Primitive는 실제 값만 둔다. alias와 Composed Color를 쓰지 않는다. 색 값 자체의 `alpha`는 실제 값이므로 허용한다. 타입은 `color`, `number`, `string`, `duration`, `easing`이다. `string`은 범주가 `font`(글꼴 이름)일 때만 허용한다.
  - Semantic은 모든 칸이 Primitive나 다른 Semantic을 가리키는 alias나 Composed Color다. 타입은 색만 허용한다.
  - Style은 `typography`와 `shadow` 복합 토큰만 둔다. 모든 필드가 변수를 가리키는 참조다. 모든 `typography`의 `fontFamily`는 `font.family.sans`를 가리킨다. `shadow`에는 `inset`이 없다. 플러그인도 바인딩해야 하는 필드가 바인딩되지 않은 Style, `fontStyle`이 바인딩된 Text Style, `paragraphSpacing`이나 `paragraphIndent`가 0이 아닌 Text Style, inner shadow가 있는 Effect Style은 오류를 낸다.
  - 경로는 최대 3단계, 이름은 kebab-case다. 모든 토큰의 CSS 변수 이름이 서로 다르다. 색은 `srgb`다. `number`는 범주가 `spacing`, `radius`, `border`, `font`, `shadow`, `outline`일 때만 허용한다. `easing`은 CSS에서 쓸 수 있는 값(cubic-bezier와 키워드)만 허용하고 `spring(...)`은 막는다. 참조 대상이 존재한다.
- 토큰 원본은 플랫폼 중립으로 설계한다. 이름, 구조, 타입은 Figma와 DTCG 기준으로 정하고, 플랫폼 관례(CSS 변수 이름, Tailwind 네임스페이스 등)는 출력 변환에서만 다룬다.
  - 경로 규칙. Figma 변수 이름은 같은 경로를 `/`로 잇는다.
    - Primitive: 범주 / (그룹) / 이름 (예: `color.gray.900`, `spacing.4`, `radius.md`)
    - Semantic: (그룹) / 이름 (예: `bg-surface`, `alpha.90`). 색만 담으므로 범주를 쓰지 않는다
    - Style: 범주 / Style 이름 (예: `typography.body.md`, `shadow.raised`). 범주는 `typography`(Text Style)와 `shadow`(Effect Style)이고 플러그인이 붙인다. Figma의 Style 이름에는 범주를 쓰지 않는다(`body/md`, `raised`)
    - 범주별 Primitive 예: `border.width.default`, `font.size.md`, `font.line-height.md`, `font.weight.semibold`, `font.family.sans`, `shadow.offset-y.md`, `outline.width.focus`, `outline.offset.focus`, `motion.duration.fast`, `motion.easing.standard`
    - 이름은 kebab-case다. 그룹은 한 단계까지만 둔다.
    - 모든 토큰의 CSS 변수 이름은 서로 달라야 한다.
  - Semantic 이름의 첫 조각은 Role이고, 아래 표에 있는 값이어야 한다. 이름은 `Role-이름`(`bg-surface`)이고, Role만으로 된 이름(`outline`)은 두지 않는다. `alpha` 그룹은 예외로 표에 따로 둔다. 토큰 빌드가 검사한다. Tailwind namespace는 Tailwind 테마에서만 쓴다.

    | Role | 칠하는 자리 | Tailwind namespace |
    |---|---|---|
    | `bg` | 배경 | `--background-color-*` |
    | `fg` | 글자 | `--text-color-*` |
    | `border` | 테두리 | `--border-color-*` |
    | `outline` | 포커스 링 | `--outline-color-*` |
    | `shadow` | 그림자(Effect Style의 색 필드) | 없음(Style 안에서만 쓴다) |
    | `alpha` 그룹 | 배경(`bg-surface`의 투명도 단계) | `--background-color-*` |

    `ring-offset` Role(포커스 링과 요소 사이의 색, `--ring-offset-color-*`)은 두지 않는다. 포커스 링을 `outline`으로 그리면 `outline-offset`의 틈이 투명해서 틈의 색이 필요 없다.
  - 색은 `srgb`로 쓰고 Figma 파일의 color profile도 sRGB로 둔다. 간격과 모서리는 원본에서 단위 없는 `number`이고, 출력에서 `px`가 된다.
  - 간격의 단계 이름은 4px의 배수로 한다 (예: `spacing.4` = 16px). 모서리는 크기 단계로 이름 짓는다 (예: `radius.sm`, `radius.md`, `radius.full`).
  - Semantic의 `alpha` 그룹은 `bg-surface`의 투명도 단계이고, 숫자는 불투명도다 (예: `alpha.90` = `bg-surface` 90%). 다른 색에 투명도를 건 토큰은 용도 이름을 붙인다.
  - Composed Color는 허용한다. 원본은 Figma 기본 export대로 `$value`에 계산한 색을, `com.figma.composedColor`에 참조 대상과 투명도(0–100)를 적는다. CSS에는 `color-mix(in srgb, var(--…) N%, transparent)`로 출력한다. 투명도 자리에 변수를 건 Composed Color는 지원하지 않는다.
- CSS 변수는 `--gyeol-` 접두사를 붙인다 (예: `--gyeol-bg-surface`). Primitive는 `:root`에, Semantic은 Primitive를 `var()`로 가리키는 Color Scheme 블록에 출력한다.
  - Style은 필드가 가리키는 변수를 `var()`로 참조하는 값으로 `:root`에 출력한다. 그래서 그림자 색은 Color Scheme을 따른다. Text Style은 필드마다 CSS 변수로 펼치고, Effect Style은 `box-shadow` 값 하나(여러 겹은 쉼표로 이음)로 낸다.
  - 공개 API는 Semantic 변수, Style 변수, 색이 아닌 Primitive 변수(`--gyeol-spacing-*`, `--gyeol-radius-*`, `--gyeol-border-width-*`, `--gyeol-font-*` 등)다. Primitive 색 변수는 출력되지만 공개 API가 아니다. 컴포넌트는 색에 Semantic만 쓴다.
- Color Scheme은 기본으로 `prefers-color-scheme`을 따르고, `<html>`에 `data-color-scheme` 속성이 있으면 그 값을 따른다. 속성은 `<html>`에서만 지원하고, 페이지 일부의 Color Scheme을 따로 바꾸는 것은 지원하지 않는다. 웹뷰에서는 네이티브 앱의 light/dark 설정이 `prefers-color-scheme`에 반영된다. Color Scheme 블록마다 CSS `color-scheme` 속성도 출력한다.
- 토큰 패키지는 공개 토큰 목록(`tokens.json`, 토큰마다 경로·타입·CSS 변수 이름)을 함께 내보낸다. 다른 패키지는 이 목록으로 토큰을 안다. 타입은 빌드가 바꾼 DTCG 타입(`color`, `dimension`, `duration`, `easing`, `fontFamily`, `fontWeight`, `typography`, `shadow`)이다. Text Style은 필드마다 CSS 변수가 있으므로 `cssVariable` 대신 필드 이름 → CSS 변수 이름인 `cssVariables`를 둔다.

확인한 사실(2026-11):

- DTCG 안정판은 2025.10이다. 색 값은 `colorSpace`와 `components`를 가진 객체이고, 테마는 Resolver 모듈(`.resolver.json`)로 정의한다.
- Style Dictionary(5.8)는 색 객체를 지원하지만 Resolver는 지원하지 않고(이슈 #1590), Tailwind `@theme` format이 내장되어 있지 않다. Terrazzo(2.10)는 둘 다 지원한다.
- Style Dictionary(5.8.0)에서 직접 빌드해 확인했다.
  - 기본 transform은 색 객체(5.3부터)와 dimension 객체(5.4부터)를 처리한다. color/size transform이 없으면 `[object Object]`가 나온다.
  - `color/css`는 sRGB로만 출력한다.
  - `size/px`는 unit을 무시하고 px를 붙인다. 그래서 rem 값에는 쓰면 안 된다.
  - 기본 `css` transformGroup의 `size/rem`은 이름과 달리 px를 rem으로 바꾸지 않는다. unit이 적혀 있으면 그대로 붙이고(`{16, px}` → `16px`), unit 없는 숫자에만 `rem`을 붙인다.
  - 참조 대상을 `include`로 넣고 `outputReferences: true`로 빌드하면 Semantic을 `var(--…)` 참조로 출력할 수 있다. `include`로 넣은 토큰도 기본으로 출력되므로, file `filter`를 `token.isSource`로 두어야 `source`의 토큰만 나온다.
  - `source`와 `include`는 경로 하나라도 glob 패턴으로 풀고, 맞는 파일이 0개여도 오류 없이 빈 결과를 돌려준다.
  - 파일 설정의 `format`은 타입 선언상 함수도 받지만, 실제로는 `hooks.formats`에 등록된 이름만 찾는다.
  - JS/TS 기본 format은 `outputReferences`를 지원하지 않는다.
  - `$type`이 없는 alias는 참조 대상의 타입을 물려받지 못한다(이슈 #1811).
- Figma는 DTCG import/export를 기본 기능으로 제공한다.
  - 단위는 collection의 mode 하나당 파일 하나다.
  - import는 색은 `srgb`/`hsl`만, dimension은 `px`만 받는다.
  - 2026-11에 export 결과를 직접 확인했다. collection마다 zip 하나(`<collection>.zip`), mode마다 `<mode>.tokens.json` 하나가 나온다. 파일 안에 collection 이름은 없고 루트 `$extensions.com.figma.modeName`에 mode 이름만 있다.
  - `$type`은 토큰마다 붙는다. 색은 `{colorSpace, components, alpha, hex}`이고 components에 32비트 float 오차가 그대로 남는다(`0.980400025844574`). FLOAT는 단위 없는 `number`다.
  - 같은 collection 안의 alias는 `"{bg-surface}"`로 나온다. collection을 넘는 alias는 `$value`에 계산한 색이 들어가고, 참조는 `com.figma.aliasData`(`targetVariableName`이 `/`로 이은 이름)에만 남는다.
  - Composed Color는 `$value`에 계산한 색, `com.figma.composedColor`에 `colorArg`(alias)와 `opacityArg`(`{type: "number", value}`, 0–100)로 나온다.
  - 토큰마다 `com.figma.variableId`가 붙고, scopes가 있으면 `com.figma.scopes`가 붙는다. Plugin API의 `STROKE_COLOR` scope는 export에서 `STROKE`로 나온다.
  - 2026-12에 확인했다. 그룹 안에서 토큰이 하위 그룹보다 먼저 나온다. 변수 순서가 `alpha/90`, `outline-focus`여도 `outline-focus`가 그룹 `alpha`보다 앞에 온다. 토큰끼리, 하위 그룹끼리는 collection의 변수 순서를 따른다.
- Figma Plugin API의 색 값은 색공간 표시가 없는 0–1 float이다. 문서의 color profile에 따라 해석된다. FLOAT는 단위가 없다.
- 웹뷰의 `prefers-color-scheme`은 네이티브 앱의 테마를 따른다(공식 문서와 엔진 소스로 확인, 실기기 미확인).
  - iOS WKWebView는 웹뷰의 `traitCollection`(`overrideUserInterfaceStyle`)을 따르고, 바꾸면 리로드 없이 반영된다.
  - Android WebView는 targetSdk 33 이상에서 앱 테마의 `isLightTheme`를 따른다.
  - targetSdk 32 이하에서는 `<meta name="color-scheme" content="light dark">`가 없으면 dark media query가 무시될 수 있다.
- shadcn/ui Figma kit(2026-10)은 collection 세 개로 나눈다. `Tailwind`(mode 1개, 팔레트), `Style`(mode = 스타일, `color/light/*`와 `color/dark/*`를 모두 가짐, radius·shadow·font 포함), `Mode`(Light/Dark, 같은 이름의 `color/light/*` 또는 `color/dark/*`를 가리킴)다. Composed Color를 여러 곳에 쓰고, `Style` 안의 토큰끼리도 가리킨다(예: `color/dark/alpha/5` → `color/dark/background` 95%).
- DTCG 2025.10에는 "참조하면서 투명도만 바꾸기"를 적는 표준 방법이 없다. Style Dictionary(5.8)는 JSON Pointer `$ref`와 `color-mix()` 출력을 지원하지 않는다. `color-mix()`는 iOS Safari 16.2, Android WebView 111부터 쓸 수 있다.

### 토큰 범주를 더하는 절차

범주 하나를 더하려면 아래를 모두 바꾼다. 하나라도 빠지면 Tailwind 기본값(`text-sm`)이 계속 남거나 사용자 `className`이 컴포넌트 클래스를 조용히 지운다.

1. Figma: 변수(필요하면 Style)를 만든다. 경로는 위 경로 규칙을 따른다.
2. 플러그인: 새 변수 타입이나 Style을 내보내게 한다.
3. 검증(`@gyeol-ui/figma-export`): 범주와 타입을 허용한다(`number` 범주 목록, Primitive 타입, Semantic Role).
4. 빌드(`@gyeol-ui/tokens`): 범주의 단위와 CSS 값 변환, 공개 토큰 목록의 타입을 더한다.
5. Tailwind 테마(`@gyeol-ui/tailwind`): namespace를 정하고, 그 namespace의 Tailwind 기본값을 비우고, `tailwind-merge` 설정 생성에 넣는다.
6. Storybook 토큰 페이지: 범주를 보여 준다.
7. 이 문서의 규칙과 Role 표를 고친다.

확인한 사실(2026-12):

- Figma 변수 타입은 `COLOR`, `FLOAT`, `STRING`, `BOOLEAN`, `TIMING`, `EASING`이다(`TIMING`/`EASING`은 Plugin API Update 133, Motion API는 Beta). 여러 값을 묶는 타입은 없고 Text Style과 Effect Style이 그 일을 한다. Text Style의 글꼴, 크기, 굵기, 줄 높이, 자간과 그림자의 색, offset, blur, spread에 변수를 바인딩할 수 있다.
- Figma 기본 export는 `STRING`을 `"$type": "string"`으로, `TIMING`을 `"$type": "duration"`(`{ value, unit: "ms" }`, Plugin API 값의 1000배)으로, `EASING`을 `"$type": "easing"`의 CSS 문자열(`cubic-bezier(0.2, 0, 0, 1)`, `ease-out`, `spring(100, 16, 1)`)로 낸다. DTCG 표준의 `fontFamily`, `cubicBezier`가 아니다. Text Style과 Effect Style은 내보내지 않고, 바인딩한 변수만 따로 나온다. Figma `FONT_WEIGHT` scope는 export에서 `FONT_STYLE`로 나온다.
- Style Dictionary(5.8.0)의 `css` transformGroup은 `typography`, `shadow`를 CSS shorthand 문자열 하나로 바꾼다. `typography` shorthand에서는 `letterSpacing`이 경고와 함께 빠지고, `expand`로 펼치면 필드마다 CSS 변수가 생긴다.
- Primer, Material, Carbon은 duration과 easing 토큰을 두고, Primer는 포커스 링 색과 `outline-width`/`outline-offset`, Spectrum은 `focus-indicator-thickness`/`-color`를 둔다.
- Text Style에 바인딩할 수 있는 필드는 `fontFamily`, `fontStyle`(STRING)과 `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`, `paragraphSpacing`, `paragraphIndent`(FLOAT)다(`@figma/plugin-typings` 1.143). `fontStyle` 값은 그 글꼴에 있는 스타일 이름이어야 하고, `fontWeight`가 글꼴에 없는 굵기면 가장 가까운 굵기가 쓰인다. 자간 변수는 px로 해석된다(Figma 도움말). 줄 높이 변수도 px로 해석된다는 보고가 일관되지만 공식 문서에는 없다.
- 토큰 스펙의 Figma 티켓(#168)에서 Plugin API로 실측했다.
  - `fontWeight`와 `fontStyle`은 함께 바인딩되지 않는다. 한쪽을 바인딩하면 다른 쪽의 바인딩이 `boundVariables`에서 사라지고 나중에 바인딩한 쪽이 이긴다. 그래서 `fontStyle`이 바인딩된 Text Style은 언제나 `fontWeight` 바인딩도 빠져 있고, 플러그인은 두 오류를 함께 낸다.
  - 바인딩한 뒤 `style.lineHeight`와 `style.letterSpacing`은 `{ unit: "PIXELS", value }`로 읽힌다(예: `body/md`의 `lineHeight`는 `{ unit: "PIXELS", value: 24 }`).
  - FLOAT, TIMING, EASING 값은 32비트 float로 저장된다. `-0.2` → `-0.20000000298023224`, TIMING `0.1`(초) → `0.10000000149011612`, EASING `x1: 0.2` → `0.20000000298023224`. 플러그인은 duration과 easing을 쓸 때 32비트 float 오차를 지운다(기본 export가 easing을 `cubic-bezier(0.2, 0, 0, 1)`로 내는 것과 같다).
  - EASING 변수 값은 `{ type: "CUSTOM_CUBIC_BEZIER", easingFunctionCubicBezier: { x1, y1, x2, y2 } }` 모양이고 `setValueForMode`에 같은 모양으로 넣는다. TIMING 값은 초 단위 숫자다.
  - `VariableScope`에는 TIMING과 EASING에 맞는 값이 없어 두 변수의 scope는 `ALL_SCOPES`로 둔다.
  - Effect Style의 그림자 값(`color`, `offset` 등)은 바인딩한 변수를 푼 값으로 읽힌다. 색은 기본 mode(light) 기준이다.
- Effect Style은 drop shadow와 inner shadow 모두 `color`, `offsetX`, `offsetY`, `radius`, `spread`를 효과마다 바인딩할 수 있다(`setBoundVariableForEffect`가 복사본을 돌려주므로 `effects` 배열을 다시 대입한다). DTCG 2025.10 `shadow`는 배열과 `inset`을 지원하고, `typography.lineHeight`는 글자 크기의 배수다.
- `pretendard`(1.3.9) 패키지의 static 판(`dist/web/static/pretendard-dynamic-subset.css`)은 `font-family: 'Pretendard'`를, variable 판(`dist/web/variable/…`)은 `'Pretendard Variable'`을 정의한다. 토큰 값 `Pretendard`와 맞는 것은 static 판이다(Storybook preview가 쓴다).
- Pretendard는 Google Fonts에 없어서 Figma 기본 글꼴이 아니다. 로컬에 설치하거나 업로드해야 하고, 플러그인도 에디터에서 보이는 글꼴만 쓸 수 있다.
- Text Style 편집 창에서 글꼴을 직접 고르면 `fontFamily` 바인딩이 풀린다. 글꼴은 변수 값으로만 바꾼다.
- `font/family/sans`가 `Pretendard`일 때 Text Style의 `fontName.style`은 굵기에 따라 `Regular`(400), `Medium`(500), `SemiBold`(600), `Bold`(700)로 읽힌다.
- Tailwind 4.3.5 기본 테마에는 `--font-*`(3), `--text-*`(13), `--font-weight-*`(9), `--tracking-*`(6), `--leading-*`(5), `--shadow-*`(7), `--inset-shadow-*`(3), `--drop-shadow-*`(6), `--text-shadow-*`(5), `--ease-*`(3), `--animate-*`(4)와 `--default-transition-*`, `--default-font-*`, `--default-mono-font-*`가 있다. `--default-transition-*`를 비우면 `transition`의 시간이 0초다. `@theme inline`에 `--default-font-family: var(--gyeol-…)`를 두면 Preflight가 `html`에 그 글꼴을 적용한다(직접 컴파일해 확인). `leading-6`은 `--spacing` 배수라서 `--spacing`이 있으면 생긴다.
- 웹뷰의 글자 크기 설정: Android WebView는 시스템 글자 크기를 text zoom에 곱해 px와 rem 글꼴 모두 키운다(앱이 `setTextZoom(100)`을 강제하면 반영되지 않는다). iOS WKWebView는 px와 rem 모두 Dynamic Type을 따르지 않고 `-apple-system-body` 같은 시스템 글꼴만 따른다.

## Tailwind 테마

- 이 절의 Tailwind 테마는 Tailwind의 `@theme` 설정이며 Theme과 무관하다(GLOSSARY).
- Tailwind 테마(`packages/tailwind`)는 공개 토큰 목록에서 생성하고 손으로 쓰지 않는다.
  - `@gyeol-ui/tokens/tokens.css`를 맨 앞에서 `@import`하고, `@theme inline`을 쓴다. 공개 CSS 변수는 `--gyeol-*` 한 벌이다.
  - 공개 토큰만 넣는다. Semantic은 Role별 namespace에 토큰 이름 그대로 넣고(예: `bg-bg-surface`, `text-fg-default`), `--color-*`에는 아무것도 넣지 않는다 ([ADR-0005](./adr/0005-tailwind-utilities-keep-token-names.md)).
  - 토큰이 있는 범주(`--color-*`, `--spacing`, `--radius-*`)의 Tailwind 기본값은 비운다. 간격은 토큰 이름으로만 쓰고(`p-4` = `var(--gyeol-spacing-4)`), `--spacing-0: 0px`만 직접 둔다. 토큰이 없는 범주(breakpoint, 애니메이션)는 해당 토큰이 생길 때 비운다.
  - 타이포그래피, 그림자, 테두리 두께, 포커스 링, 모션 범주의 namespace는 아래와 같다. 이 namespace들 중 Tailwind 기본 테마에 값이 있는 것만 비운다. `--border-width-*`, `--outline-width-*`, `--outline-offset-*`, `--transition-duration-*`는 기본 테마에 값이 없어 `initial`을 두지 않는다.
    - Text Style → `--text-*`. 줄 높이, 자간, 굵기는 보조 변수(`--text-body-md--line-height`, `--letter-spacing`, `--font-weight`)로 넣는다(`text-body-md`). Tailwind의 `--text-*` 보조 변수에는 글꼴이 없으므로 글꼴은 `--font-*`로 따로 낸다(`font-sans`).
    - 컴포넌트는 글꼴 클래스를 붙이지 않는다. `--default-font-family`를 `var(--gyeol-font-family-sans)`로 두어 Preflight가 `html`에 글꼴을 적용하고, 컴포넌트는 그 글꼴을 물려받는다.
    - Effect Style → `--shadow-*`(`shadow-raised`)
    - `motion.duration` → `--transition-duration-*`(`duration-fast`). `--duration-*`로는 클래스가 생기지 않는다. `motion.easing` → `--ease-*`(`ease-standard`)
    - `--default-transition-duration`과 `--default-transition-timing-function`은 `motion.duration.normal`과 `motion.easing.standard`로 둔다. 비우면 `transition` 클래스의 시간이 0초가 되고, Tailwind 기본값(150ms)을 남기면 토큰에 없는 값이 된다.
    - `prefers-reduced-motion`은 토큰에서 다루지 않는다. 등장·퇴장이 있는 컴포넌트가 `motion-reduce:`로 직접 처리한다. duration을 0으로 바꾸면 `transitionend`에 기대는 퇴장 처리가 꼬일 수 있기 때문이다.
    - `border.width` → `--border-width-*`. 같은 `border-` 접두어를 `border` Role 색(`--border-color-*`)과 나눠 쓴다: `border-default`는 두께, `border-border-default`는 색이다. Tailwind는 이 namespace로 각 변(`border-t-default`, `border-x-default`)과 `divide-x-default`, `divide-y-default`도 만든다.
    - `outline.width` → `--outline-width-*`, `outline.offset` → `--outline-offset-*`. 색은 `outline` Role → `--outline-color-*`(`outline-focus outline-offset-focus outline-outline-focus`)
    - Style이 가리키는 Primitive(`font.size`, `font.weight`, `font.line-height`, `shadow.offset-y` 등)는 Tailwind namespace에 넣지 않는다. 디자이너가 적용하는 단위가 Style이라서, 필드를 따로 쓰면 Figma에 없는 조합이 생긴다. 더하는 것은 깨지는 변경이 아니지만 빼는 것은 깨지는 변경이므로 필요해질 때 더한다. CSS 변수(`--gyeol-font-*`)는 계속 공개한다.
    - 토큰과 대응하지 않는 이웃 namespace(`--inset-shadow-*`, `--drop-shadow-*`, `--text-shadow-*`)도 비운다. 디자인 시스템 밖의 그림자가 들어오지 않게 하려는 것이다. `--default-mono-font-family`는 남겨 `code` 요소가 기본 mono 스택을 쓴다.
    - 애니메이션(`--animate-*`)은 디자인 결정으로 보지 않아 토큰이 없고, Tailwind 기본값(`animate-spin`, `animate-ping`, `animate-pulse`, `animate-bounce`)을 그대로 쓴다. 로딩 표시의 회전 속도 같은 값은 관례를 따른다. 나중에 애니메이션 토큰을 만들어 기본값을 비우면 깨지는 변경이다. `tailwind-merge` 기본 설정이 네 이름을 알아서 설정에 넣지 않는다.
    - 테마를 비워도 숫자로 생기는 유틸리티(`border`, `border-2`, `outline-2`, `outline-offset-2`, `duration-150`, `ease-linear`), `*-none`, 임의값은 남는다. 막을지는 eslint-plugin에서 다룬다.
  - `tailwind-merge` 설정 객체도 같은 매핑(토큰 → namespace)으로 생성해 export한다. Tailwind 클래스 이름을 아는 곳이 이 패키지 하나라서, 범주나 값이 바뀔 때 설정이 테마와 함께 바뀐다. 평범한 객체라서 이 패키지는 `tailwind-merge`에 의존하지 않는다. `@gyeol-ui/tailwind/tailwind-merge` subpath의 `tailwindMergeConfig`로 내보낸다(JS와 `.d.ts`). 사용법은 "컴포넌트 스타일"에 있다.
  - `dark:` variant는 "스타일과 토큰"의 Color Scheme 규칙과 같게 다시 정의한다.
  - CSS export에는 `style`이나 `default` 조건을 둔다. `tailwindcss`는 peer(`^4`)다.

확인한 사실(2026-11, Tailwind 4.3.5에서 직접 컴파일):

- `--background-color-*`, `--text-color-*`, `--border-color-*`, `--ring-offset-color-*` 같은 유틸리티별 namespace는 동작하지만 공식 문서에는 `--color-*`만 있다. 모두 마지막에 `--color-*`로 폴백한다. `divide-*`는 `--border-color-*`를 쓴다.
- `@theme inline`은 변수를 내보내지 않고 유틸리티에 값을 바로 넣는다. 기본 `@theme`은 `:root`에 Tailwind 변수를 한 벌 더 만들고, 하위 요소에서 `--gyeol-*`를 다시 정의해도 반영되지 않는다.
- `--spacing-*: initial`은 `--spacing` 배수도 지워 `p-0`까지 사라진다. `--*: initial`은 breakpoint와 글자 크기도 지운다. `rounded-full`, `p-px`, `w-full`, 임의값, `bg-transparent`/`bg-current`는 남는다.
- 투명도 수식어(`/50`)는 `color-mix(in oklab, …)`로 나오고, 지원하지 않는 브라우저에서는 불투명한 원래 색으로 폴백한다.
- `@tailwindcss/node`, `@tailwindcss/postcss`, `@tailwindcss/vite` 모두 패키지 CSS 안의 다른 패키지 CSS `@import`를 푼다. resolver는 `style` 조건을 보고, `import` 조건만 있으면 실패한다.
- compile API의 `build()`는 앞서 넣은 후보를 계속 쌓는다.
- `--text-body-md`(보조 변수 `--text-body-md--line-height`), `--font-*`, `--font-weight-*`, `--leading-*`, `--tracking-*`, `--shadow-*`, `--ease-*`, `--animate-*`, `--transition-duration-*`, `--outline-width-*`, `--outline-offset-*`, `--outline-color-*`는 모두 클래스를 만든다. `--duration-*`와 `--shadow-color-*`는 클래스를 만들지 않는다. `--shadow-*`와 color namespace가 함께 있으면 `shadow-<색 토큰>`은 `--tw-shadow-color`가 된다.
- `--border-width-*`도 클래스를 만든다(2026-12, #222). `border-default`, 각 변(`border-x`·`y`·`s`·`e`·`bs`·`be`·`t`·`r`·`b`·`l-default`), `divide-x-default`, `divide-y-default`가 모두 이 namespace를 보고, `border-style: var(--tw-border-style)`을 함께 켠다. 기본 테마에는 이 namespace의 값이 없어 `--border-width-*: initial`이 있든 없든 결과가 같으므로 두지 않는다. `border`(값 없음)는 `1px`로 고정이고, `border-0`, `border-2`, `divide-x`, 임의값은 남으며, `border-px`, `border-sm`, `border-thin`은 생기지 않는다.
- `tailwind-merge`(3.7) 기본 설정은 테두리 두께를 `border-w`, `border-w-x`·`y`·`s`·`e`·`bs`·`be`·`t`·`r`·`b`·`l`, `divide-x`, `divide-y` 그룹으로 나누고 숫자와 임의값만 받는다. 모르는 이름(`border-default`)은 테두리 색으로 본다.
- `prettier-plugin-tailwindcss`(0.8)는 v4에서 `tailwindStylesheet`가 필수다. 패키지 이름이 아니라 파일 경로만 받고, 그 CSS에 `@import "tailwindcss"`가 있어야 한다.

## 컴포넌트

- 공개 API는 Compound Component, `render` prop, State Attribute(`data-*`)로 통일한다 ([ADR-0002](./adr/0002-compound-render-prop-public-api.md)).
- 동작이 있는 컴포넌트는 `@base-ui/react`의 컴포넌트를 감싸서 만든다. Phase 1에서는 Button(IconButton도 이 위에), Checkbox, Radio, Switch, TextField, Tabs, Dialog, Menu, Tooltip이고, 직접 만드는 것은 Base UI에 대응이 없는 Text/Heading뿐이다 ([ADR-0013](./adr/0013-base-ui-as-component-foundation.md)).
  - `@base-ui/react`는 `react`의 `dependencies`(`^1.9.0`)이고, 컴포넌트마다 subpath(`@base-ui/react/tabs`)로 import한다. Base UI의 값과 타입은 다시 export하지 않는다.
  - Base UI Part의 props는 전부 통과시킨다. 고른 props만 받으면 Base UI가 prop을 더할 때마다 따라 열어야 하고, Base UI 문서의 예제가 gyeol-ui에서 동작하지 않을 수 있기 때문이다. 그래서 Base UI의 prop 추가와 삭제가 그대로 gyeol-ui 공개 API의 변화가 된다.
  - 공개 타입(`Tabs.List.Props`, `Tabs.List.State`)은 Base UI의 `Props`/`State`에서 만든다. 다시 export하지는 않지만 공개 타입 안에 Base UI 타입이 드러나고, 선언 파일은 `@base-ui/react`와 `class-variance-authority`의 타입을 import한다. 둘 다 `dependencies`라 사용자 쪽에서 풀린다. 쓰는 방법은 [코딩 규칙](./coding-standards.md)의 "Base UI 위의 컴포넌트"를 따른다.
  - 직접 만드는 Part(Text/Heading)도 `render`와 State Attribute를 Base UI와 같은 방식으로 처리하려고 `@base-ui/react/use-render`의 `useRender`와 `@base-ui/react/merge-props`의 `mergeProps`를 쓴다.
  - Menu와 Tooltip의 위치 계산은 Base UI에 내장된 Floating UI를 쓰고, `data-side`/`data-align`도 Base UI가 붙이는 값을 따른다.
  - Phase 2 이후에도 기본은 Base UI다. Base UI에 없거나 막히는 컴포넌트(날짜, 가상화, IME가 걸리는 Combobox)만 그 Phase를 시작할 때 컴포넌트마다 `react-aria` hooks 예외로 정하고 이유를 기록한다.
- `react`의 peer는 `react >=18`과 `react-dom >=18`이다. `react-dom`은 Base UI가 peer로 요구한다. 개발과 Storybook은 React 19로 하고, React 18 검사는 CI의 별도 job에서 한다("품질"). 18을 지원하므로 Part는 `forwardRef`로 감싸고 19 전용 API는 쓰지 않는다.

확인한 사실(2026-11):

- Base UI(1.9)에는 날짜 컴포넌트와 내장 가상화가 없고, Combobox의 IME 이슈가 아직 열려 있다. React Aria(RAC 1.22)는 ko-KR 문구와 CJK IME 수정 사항을 갖추고 있다.
- `@base-ui/react`(1.9.0)의 peer는 `react ^17 || ^18 || ^19`이고 `date-fns`는 optional peer다. `use-render`와 `merge-props`도 공개 export에 있다.
- Base UI(1.9)의 Part는 `React.forwardRef(function TabsRoot(…))`이고 `displayName`은 dev에서만 붙인다. Part의 `className`과 `style`은 문자열(객체)이나 `(state) => …` 함수를 받는다. 래퍼를 만들 때 쓰라고 안내하는 타입은 `Tooltip.Root.Props`이고, 이 타입들이 확장하는 `BaseUIComponentProps`는 `internals/` 경로에만 있다. `cn` 같은 클래스 병합 유틸은 없다(`mergeClassNames`는 문자열을 이어 붙이기만 한다).
- `useRender`는 `state`의 참인 값을 `data-*`로 바꾸고(`true`는 빈 문자열, 거짓은 뺌), `ref`에 배열을 받아 React 18의 `forwardRef` ref를 합친다. `useRender.ComponentProps`의 `className`은 문자열만 받는다.
- shadcn/ui(Base UI 버전)와 Coss UI는 Base UI props를 전부 통과시키고, 사용자 `className`을 `cn(…, className)`에 그대로 넣는다. 함수형 `className`은 타입 검사를 통과하고 런타임에 사라진다(`clsx("a", () => "b")`는 `"a"`, [shadcn-ui/ui#11751](https://github.com/shadcn-ui/ui/issues/11751)). 둘 다 `forwardRef` 없는 함수 컴포넌트라 React 19를 전제한다.
- 크기(esbuild minify + gzip, react 제외): Tabs 13.8KB, Menu 62.6KB, Dialog 24.2KB, Tooltip 34.5KB, Checkbox 8.6KB, RadioGroup 7.6KB, Switch 6.5KB, Button 3.3KB, Field 10.1KB, 10개 합계 85.7KB. 같은 10개를 `react-aria` hooks로 쟀을 때는 53.4KB였다([조사](https://github.com/gyeol-ui/gyeol-ui/issues/151)).

### 컴포넌트 스타일

- 사용자는 아래 세 줄로 쓴다. `@gyeol-ui/react/tailwind.css`에는 `@source "./dist";` 한 줄만 있어서, 사용자의 Tailwind가 `node_modules` 안의 컴포넌트 클래스를 찾게 한다. 사용자가 `@source` 경로를 직접 쓰지 않게 하려는 것이다. 이 방식이 실패하는 환경에서는 `@source "<node_modules까지의 상대 경로>/@gyeol-ui/react/dist";`를 대안으로 문서에 적는다.
  ```css
  @import "tailwindcss";
  @import "@gyeol-ui/tailwind";
  @import "@gyeol-ui/react/tailwind.css";
  ```
- `tailwind.css` export에는 `style`과 `default` 조건을 둔다(`@gyeol-ui/tailwind`와 같다). `sideEffects`는 `["*.css"]`다.
- 미리 빌드한 CSS는 내보내지 않는다. 사용자 Tailwind와 함께 쓰면 같은 규칙이 두 벌 생기고, 나중에 선언된 레이어가 사용자의 `utilities`를 이기기 때문이다.
- `@gyeol-ui/tailwind`(`workspace:^`)와 `tailwindcss`(`^4`)는 `react`의 peer다. 테마는 사용자 앱 전체가 함께 쓰는 설정이라 앱에 한 벌만 있어야 하므로, `react`의 `tailwind.css`가 테마를 `@import`하지 않는다. 지원하는 Tailwind 최소 버전은 `@gyeol-ui/tailwind`의 `tailwindcss` peer 범위로 표현한다. 컴포넌트가 4.x 중간에 생긴 유틸리티나 지시어를 쓰기 시작하면 그 하한을 올린다.
- 사용자의 `className`은 `tailwind-merge`로 컴포넌트 클래스와 병합해, 겹치는 컴포넌트 클래스를 지운다. Tailwind는 클래스를 HTML에 적힌 순서가 아니라 자기 기준으로 정렬하므로, 병합하지 않으면 `className="p-2"`가 컴포넌트의 `p-4`를 이기지 못할 수 있다.
  - variant는 `cva`로, 병합은 `clsx`와 `tailwind-merge`를 합친 `cn`으로 한다. 셋 다 `react`의 `dependencies`다. `cn`은 `packages/react/src/@shared/cn.ts`에 둔다.
  - `cn`은 공개하지 않는다. 공개하면 `cn`의 시그니처와 `tailwind-merge` 버전이 공개 API에 묶이고, 나중에 내보내는 것은 깨지는 변경이 아니지만 빼는 것은 깨지는 변경이다. 사용자가 자기 `cn`을 만드는 방법(`@gyeol-ui/tailwind`의 설정 객체를 `extendTailwindMerge`에 넘기기)은 README에 적는다.
  - `tailwind-merge`는 `@gyeol-ui/tailwind`가 생성한 설정 객체를 `extendTailwindMerge`에 넘겨 쓴다(위 "Tailwind 테마"). 기본 설정은 숫자나 크기 이름(`sm`, `md`)이 아닌 토큰 이름을 모른다. 그래서 `text-body-md`를 색으로 오인해 `text-fg-*`를 지우고, `shadow-raised`를 그림자 색으로 오인한다. 사용자도 자기 `cn`에서 같은 설정을 쓸 수 있다.
  - `prettier-plugin-tailwindcss`에는 `tailwindFunctions: ["cva", "cn"]`을 준다.
- 사용자 Tailwind의 `prefix()`는 지원하지 않는다. dist 안의 클래스 문자열이 prefix와 맞지 않기 때문이다.
- 컴포넌트 클래스를 쓰는 규칙은 [코딩 규칙](./coding-standards.md)의 "컴포넌트 스타일"을 따른다.

확인한 사실(2026-12, Tailwind 4.3.5):

- Tailwind의 자동 source 감지는 `node_modules`를 스캔하지 않는다. 패키지가 낸 CSS 안의 `@source`는 그 CSS 파일 위치(symlink면 실제 경로) 기준으로 풀리고, 일반 설치, pnpm symlink 설치, 앱 밖 symlink에서 모두 컴포넌트 클래스가 생성됐다(CLI, `@tailwindcss/node`).
- Vite(8.4, `@tailwindcss/vite` 4.3.5)와 `@tailwindcss/postcss`(4.3.5, postcss-cli)에서도 위 세 줄로 컴포넌트 클래스가 생성됐다. `pnpm pack`한 `@gyeol-ui/react`(임시 fixture를 진입점으로 넣은 빌드)와 `@gyeol-ui/tailwind`를 저장소 밖 앱에 설치했고, 앱 소스에 없는 fixture 클래스 13개(토큰 클래스, `focus-visible:`, `data-disabled:` variant 포함)가 모두 생성됐다. 세 번째 줄을 빼면 0개였다([#199](https://github.com/gyeol-ui/gyeol-ui/issues/199)).
- 미리 빌드한 CSS를 사용자 Tailwind와 함께 쓰면 토큰 블록과 유틸리티가 두 벌 들어갔다. Vite, webpack(css-loader), `@tailwindcss/postcss` 모두 같은 `@import`의 중복을 합치지 않았다.
- HeroUI 3.2, daisyUI 5, shadcn/ui는 사용자의 Tailwind가 컴포넌트 CSS를 생성하게 하고, Tailwind를 쓰지 않는 사용자는 지원하지 않는다.
- 커스텀 variant로 컴포넌트 클래스를 `utilities` 안의 하위 레이어에 넣으면(`@custom-variant gy (@layer gyeol);`) `tailwind-merge` 없이 사용자 유틸리티가 이긴다(Chromium에서 확인). 선례를 찾지 못해 쓰지 않는다(ADR-0010).
- `tailwind-merge`(3.7)의 기본 설정은 `text-fg-default`와 `text-sm`, `bg-bg-*`, `p-4` 같은 지금의 토큰 클래스를 올바르게 병합한다. 새 범주의 토큰 이름에서는 깨진다(3.7.3, 49개 사례 중 27개). `text`, `shadow`, `radius` theme은 크기 이름(`/^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/`)만, `spacing`은 숫자만 알아서 `text-body-md`, `shadow-raised`는 색 그룹으로 떨어진다. `font-weight`, `leading`, `tracking`, `ease`, `animate`는 고정 목록이고, `duration`, `outline-w`, `outline-offset`은 숫자만 받는다. `extendTailwindMerge`의 `extend.theme`(`text`, `shadow`, `font-weight`, `leading`, `tracking`, `ease`)와 `extend.classGroups`(`duration`, `outline-w`, `outline-offset`)에 토큰 이름을 넣으면 49개 모두 맞게 병합한다. 색 토큰은 `color` theme이 아무 값이나 받으므로 넣지 않아도 된다. `tailwind-variants` 4는 기본 진입점에 자체 병합 엔진을 넣고 다른 병합기와 함께 쓰지 말라고 적는다. 크기(min+gzip)는 `cva` 0.55 kB, `tailwind-variants/lite` 5.7 kB, `tailwind-merge` 8.8 kB다.

### `react`의 export

- 공개 subpath는 `.`(모든 컴포넌트), `./<component>`(컴포넌트 하나, 예: `@gyeol-ui/react/dialog`, `@gyeol-ui/react/text-field`), `./tailwind.css`, `./package.json`이다. 컴포넌트 이름은 kebab-case로 쓰고 소스 폴더 이름과 같다. icons와 같은 관례다.
- `exports`에는 컴포넌트 subpath를 하나씩 적고 와일드카드(`"./*"`)는 쓰지 않는다. 컴포넌트 코드 티켓이 한 줄씩 더한다. 공개 경로가 늘어나는 것이 `package.json` diff로 리뷰에 드러나고, `dist/@shared` 같은 내부 폴더가 subpath로 열리지 않게 하려는 것이다. icons는 Icon이 생성되므로 와일드카드를 쓴다.
- 빌드는 tsdown `unbundle: true`로 모듈 하나를 파일 하나로 낸다. Part 파일마다 둔 `'use client'`가 파일 단위로 남게 하려는 것이다.
- Part가 둘 이상인 컴포넌트는 네임스페이스로만 공개한다(`Dialog.Root`, `Dialog.Trigger`). `DialogRoot` 같은 평평한 이름의 값은 공개하지 않는다. import하는 방법을 하나로 두려는 것이다.
- Part가 하나뿐인 컴포넌트는 네임스페이스 없이 평평하게 공개한다(`Button`). 나중에 Part가 늘어 `Button.Root`로 바꾸면 깨지는 변경이다. Part가 몇 개인지는 각 컴포넌트 스펙에서 정한다.
- 타입은 `Dialog.Root.Props`, `Dialog.Root.State`처럼 네임스페이스 아래에 붙이고, 문서와 예제는 이 이름만 쓴다. `DialogRootProps` 같은 평평한 타입은 공개하지 않는다. 평평한 타입이 필요한 것은 gyeol-ui를 감싼 컴포넌트를 `declaration: true`로 빌드해 배포하는 경우뿐인데(네임스페이스로만 닿는 타입은 TS2742 "cannot be named without a reference to …"로 실패한다), 이 사용 방식은 지금 지원하지 않는다. 지원하게 되면 각 진입점에 Part마다 `export type *`를 더하고, 감싼 컴포넌트를 `declaration: true`로 검사하는 공개 타입 테스트(Base UI의 `test/public-types`)를 함께 만든다. export를 더하는 것이라 깨지는 변경이 아니다.
- hook이나 state를 쓰는 Part 파일은 맨 위에 `'use client'`를 둔다. 진입 파일에만 두면 그 진입점의 모든 모듈이 클라이언트 경계가 된다. 빌드 결과의 Part 파일 맨 위에 표시가 남는다(아래 확인한 사실). 빌드할 때 Part마다 나는 rolldown의 `MODULE_LEVEL_DIRECTIVE` 경고는 tsdown 설정(`checks.moduleLevelDirective: false`)으로 이 경고만 끈다. 표시가 남는 것을 알고 있는 경고라, 진짜 경고를 묻지 않게 하려는 것이다.
- 폴더와 파일 배치는 [코딩 규칙](./coding-standards.md)의 "`react`의 Part 파일"을 따른다.

확인한 사실(2026-12):

- Base UI(1.9)는 `export * as Dialog from './index.parts'`로 네임스페이스만 값으로 공개하고, `export type *`로 평평한 타입도 공개한다. 평평한 타입은 감싼 라이브러리의 선언 파일 생성(TS2742)을 고치려고 [더했다](https://github.com/mui/base-ui/pull/2912).
- Base UI와 Ark는 컴포넌트 파일마다 `'use client'`를 두고, Radix는 패키지 `index.ts`에 둔다.
- tsdown(0.23.7, rolldown 1.3.2) `unbundle: true` 빌드에서, 진입점(`<컴포넌트>/index.ts`)이 다시 export하는 Part 파일의 결과(`dist/…/<Part>.js`) 맨 위에 `"use client";`가 남았다. 진입점 결과에는 붙지 않는다. 빌드할 때 rolldown이 `MODULE_LEVEL_DIRECTIVE` 경고("may not be preserved when bundling")를 내지만 표시는 남는다. `pnpm pack`해 앱에 설치한 파일에도 남아 있었다([#199](https://github.com/gyeol-ui/gyeol-ui/issues/199)).

### Part 어휘

같은 뜻의 Part는 Phase 1 전체에서 아래 이름을 쓴다. Base UI의 어휘를 따른다(Radix의 `Content`, `Overlay` 대신 `Popup`, `Backdrop`). 컴포넌트에 어떤 Part가 있는지는 각 컴포넌트 스펙에서 정하고, 목록에 없는 이름이 필요하면 스펙에서 정해 여기에 더한다.

| 쓰임 | 이름 |
|---|---|
| 공통 | `Root`, `Trigger`, `Label`, `Description`, `Indicator`(체크 표시 등), `Close` |
| 떠 있는 것(Dialog, Menu, Tooltip) | `Portal`, `Positioner`, `Popup`, `Backdrop`, `Arrow` |
| 제목 | `Title` |
| 목록 | `Item`, `Group`, `GroupLabel`, `Separator` |
| 탭 | `List`, `Tab`, `Panel` |
| 입력 | `Input`, `Error` |

### State Attribute

- State Attribute를 짓고 내는 규칙은 [코딩 규칙](./coding-standards.md)의 "State Attribute"를 따른다.
- State Attribute 이름 목록은 Part마다 문서에 적고, 상수 목록으로 export하지 않는다. 한 번 export하면 빼는 것이 깨지는 변경이고, 나중에 더하는 것은 깨지지 않기 때문이다. Base UI는 Part마다 `DialogPopupDataAttributes` 같은 목록을 export한다.
- Phase 1에서는 아래 이름을 쓴다. 이 표는 어휘이고, 컴포넌트에 어떤 Part가 있는지는 각 컴포넌트 스펙에서 정한다. 목록에 없는 이름이 필요하면 Base UI의 이름을 확인하고 스펙에서 정해 여기에 더한다.

| State Attribute | 붙는 Part |
|---|---|
| `data-disabled` | Button, IconButton, Checkbox, Radio, Switch, TextField, Tab, Menu `Item` |
| `data-loading` | Button(Base UI 어휘에 없다. loading 중에는 `data-disabled`도 함께 붙는다) |
| `data-checked` / `data-unchecked` | Checkbox, Radio, Switch, 체크할 수 있는 Menu `Item` |
| `data-indeterminate` | Checkbox |
| `data-readonly`, `data-required`, `data-invalid` | Checkbox, Radio, Switch, TextField |
| `data-active` | `Tab` |
| `data-highlighted` | Menu `Item` |
| `data-popup-open` | Dialog, Menu, Tooltip의 `Trigger` |
| `data-open` / `data-closed` | Dialog, Menu, Tooltip의 `Popup`, Dialog의 `Backdrop` |
| `data-starting-style` / `data-ending-style` | 위 `Popup`, `Backdrop` |
| `data-orientation="horizontal\|vertical"` | Tabs |
| `data-side`, `data-align` | Menu, Tooltip의 `Popup` |

- Text/Heading에는 State Attribute가 없다.
- 폼 컨트롤은 Phase 1에서 `disabled`, `readonly`, `required`, `invalid`만 낸다. Base UI가 `Field`로 관리하는 `data-valid`, `data-dirty`, `data-touched`, `data-filled`, `data-focused`는 폼 검증을 다루는 단계에서 정한다.
- 등장과 퇴장 애니메이션은 Base UI처럼 JS로 다룬다. `Popup`이 나타난 첫 순간에 `data-starting-style`을 붙이고, 닫힌 뒤에는 퇴장 애니메이션이 끝날 때까지 `Popup`을 DOM에 남기며 그동안 `data-ending-style`을 붙인다. CSS `@starting-style`과 `transition-behavior: allow-discrete`만으로 처리하는 방법도 있지만, 지원하지 않는 브라우저와 웹뷰에서도 같은 모양을 내려고 고르지 않았다. 퇴장이 끝났음을 감지하는 방법은 Dialog 스펙에서 정한다.

확인한 사실(2026-12):

- Base UI(1.9)는 두 값 상태를 불리언 속성 쌍(`data-open`/`data-closed`)으로, 방향·위치만 값(`data-orientation`, `data-side`)으로 낸다. Radix와 Ark는 `data-state="open|closed"`에 값을 담고, RAC는 `data-selected`, `data-hovered` 같은 불리언을 낸다.
- Tab 선택은 Base UI가 `data-active`, RAC와 Ark가 `data-selected`, Radix가 `data-state="active"`다. Base UI는 `data-selected`를 Select 같은 목록 항목이 골라진 상태에 쓴다.

### Figma 컴포넌트 이름

Figma 라이브러리의 컴포넌트, Part, property 이름은 React 코드의 이름을 글자 그대로 쓴다. Code Connect template이 변환표 없이 이름으로 짝을 찾게 하려는 것이다([ADR-0011](./adr/0011-figma-names-match-code.md)). Icon의 이름 규칙은 "아이콘"을 따른다.

- component set 이름은 React 값 이름이다(`Button`, `IconButton`, `Tabs`).
- Part
  - 자기 property가 있는 Part는 Figma 컴포넌트로 따로 만들고 코드 경로로 이름 붙인다(`Tabs.Tab`). 디자이너가 직접 끼워 넣으므로 publish한다.
  - property가 없는 Part는 컴포넌트로 만들지 않고 레이어로 두며, 레이어 이름을 코드 경로로 쓴다(`Tabs.List`). 부모 안에 놓인 Part instance의 레이어 이름도 코드 경로로 쓴다. Code Connect가 자식을 레이어 이름으로 찾기 때문이다.
  - Part도 아니고 디자이너가 직접 쓰지도 않는 조립용 부품은 이름을 `.`으로 시작해 publish에서 숨긴다(`.button-base`).
  - 이름에 `/`는 쓰지 않는다. Figma에서 `/`는 계층과 variant 값을 나누는 문자다.
- VARIANT property
  - 이름은 React prop 이름 그대로(camelCase), 값은 `cva` key 그대로(소문자 kebab-case) 쓴다(`variant=primary, size=md`).
  - Figma의 기본 variant는 `cva`의 `defaultVariants`와 같게 둔다. 이름에 `(default)`를 붙이지 않는다.
  - 모양을 바꾸는 boolean prop은 값이 `true`/`false`인 VARIANT 하나로 둔다(`disabled=true|false`). Figma가 토글로 보여 준다. 상태를 `state` 하나에 몰아넣지 않는다. `checked`와 `disabled`를 함께 켠 조합을 그리기 위해서다.
  - hover, 눌림, 포커스처럼 코드에서 CSS 의사 클래스가 잡는 상태는 Figma 전용 VARIANT `interaction`에 둔다. 값은 `default`, `hover`, `active`, `focus-visible`이다. Code Connect template은 `interaction`을 읽지 않는다.
- 내용 property(BOOLEAN, TEXT, INSTANCE_SWAP, SLOT)는 용도를 camelCase로 이름 붙인다(`label`, `icon`, `showIcon`). 코드의 prop이 될지 children이 될지는 컴포넌트마다 다르므로 그 컴포넌트의 Code Connect template에서 정한다. BOOLEAN은 레이어를 보이거나 숨길 때만 쓴다.
- Figma 컴포넌트의 property를 고치는 PR은 그 컴포넌트의 Code Connect template도 함께 고친다. Figma property와 React props를 비교하는 검사는 두지 않는다. prop은 자주 바뀌지 않고, 이름이 어긋나면 template에서 드러나기 때문이다.

확인한 사실(2026-12):

- Figma 도움말은 이름의 대소문자 규칙을 두지 않고 팀이 정하라고 한다. `/`로 이은 컴포넌트를 variant로 합치면 첫 조각이 component set 이름, 나머지가 property 값이 된다. 컴포넌트 이름을 `.`으로 시작하면 publish에서 숨겨진다.
- BOOLEAN property는 레이어 보이기/숨기기만 한다. BOOLEAN, TEXT, INSTANCE_SWAP 이름에는 `#<id>` 접미사가 붙고, 이름을 바꾸면 id도 바뀐다. VARIANT는 접미사가 없다.
- Code Connect template의 `getEnum`은 Figma 값과 key를 정확히 비교하고 정규화하지 않는다. 자식 instance는 레이어 이름으로 찾는다(`findInstance`).
- GitHub Primer는 Figma property를 코드에 적힌 그대로(camelCase, 값 소문자) 쓰고, Code Connect에서 Part를 `ActionList.GroupHeading` 같은 이름으로 찾는다. GitLab Pajamas는 property 이름 첫 글자를 대문자로, 값을 소문자로 쓴다. Material 3, Untitled UI, shadcn 커뮤니티 키트의 실제 이름은 확인하지 못했다.

### Figma 컴포넌트 만들기

- 에이전트가 `use_figma`로 만들고, 사람은 Figma에서 결과를 보고 고칠 점을 말한다. 사람이 직접 다듬어도 된다. 이름 규칙이 기계적이라 에이전트가 빠짐없이 지키기 좋고, 사람은 판단에 집중하게 하려는 것이다.
- 스펙 안에서 Figma 컴포넌트는 코드보다 먼저 만든다(ADR-0001). 순서와 티켓은 [`workflow.md`](./workflow.md)의 "Figma 티켓"을 따른다.
- 값은 모두 Variables와 Style에 바인딩한다. 색, 간격, 모서리, 테두리 두께는 Variables에, 글자는 Text Style에, 그림자는 Effect Style에 묶는다. raw 값은 쓰지 않는다. 코드가 토큰 유틸리티만 쓰는 것과 짝을 맞추려는 것이다. 바인딩할 토큰이 없으면 raw 값으로 메우지 않는다. Figma에서 토큰을 먼저 더하고 동기화한다. 새 범주이면 "토큰 범주를 더하는 절차"를 따른다.
- 바인딩 규칙의 예외는 Figma가 값을 변수에 묶을 수 없는 곳뿐이다.
  - 포커스 링 offset: Figma stroke에는 CSS `outline-offset` 같은 빈틈이 없어, `interaction=focus-visible`의 포커스 링은 버튼 밖에 절대 위치로 놓은 `focus-ring` 사각형으로 그린다. 색, 두께, 모서리는 바인딩하고, 버튼과 링 사이의 틈(`outline.offset.focus`)은 좌표로만 표현된다. Figma는 좌표를 변수에 바인딩할 수 없으므로, `outline.offset.focus`를 바꾸면 Figma 링 위치도 손으로 고친다.
  - loading 내용 레이어의 opacity: `loading=true` variant에서 라벨과 Icon 레이어의 opacity를 0%로 둔다. 코드의 `opacity-0`과 짝이다. 0%와 100%는 디자인 값이 아니라 숨기고 보이는 스위치이므로 바인딩하지 않는다.
- `spinner`의 위치는 바인딩 예외가 아니다. `spinner`는 절대 위치에 constraints Center/Center로 놓이고 크기는 변수에 바인딩돼 있어, x·y는 constraints가 계산한 결과일 뿐 손으로 맞춘 값이 아니고 이어진 토큰도 없다(2026-12 Figma에서 loading variant 9개 확인). 포커스 링 offset과 달리 토큰을 바꿔도 손으로 고칠 곳이 없다.
- 페이지는 컴포넌트마다 하나이고 이름은 React 값 이름이다(`Button`, `Tabs`). Part 컴포넌트(`Tabs.Tab`)와 조립용 부품(`.button-base`)은 부모와 같은 페이지에 둔다. Icon은 `Icons` 페이지에 둔다.
- variant 행렬은 일어날 수 없는 조합만 빼고 모두 그린다. 예를 들어 `disabled=true`에는 `interaction=default`만 둔다. 디자이너가 instance에서 고른 조합이 비어 있지 않게 하려는 것이다.
- Text/Heading은 Figma 컴포넌트로 만들지 않는다. 디자이너는 Text Style을 텍스트 레이어에 그대로 쓴다. 컴포넌트로 감싸면 글자를 고칠 때마다 instance 안으로 들어가야 하기 때문이다. 그래서 Text/Heading에는 Code Connect template도 없다.
- 기본값에서 숨겨진 레이어(켜는 Icon 등)가 있는 컴포넌트는 페이지의 variant 행렬 아래에 그 레이어를 켠 예제를 행렬과 같은 모양(행 라벨, 열 제목)으로 그린다. component set의 variant는 숨겨진 레이어를 끈 기본값이라, 켠 모습을 디자이너와 개발자가 볼 곳이 없기 때문이다. 예제는 instance라 publish되지 않는다. Dev Mode에서 실제로 쓰일 모양의 Code Connect 예시를 보거나 에이전트가 `preview`할 대상으로도 쓴다.
  - Button: "Button with icons" frame. 행은 variant / size 9개, 열은 `startIcon`, `endIcon`, `startIcon + endIcon`이다.
- Code Connect template은 Button이 첫 예다. Button 다음 스펙부터는 코드 티켓이 컴포넌트의 Code Connect template(`<컴포넌트>.figma.ts`)을 함께 더한다. 쓰는 규칙은 "Code Connect"를 따른다.

## Figma

- Professional Full seat를 기준으로 한다. Variables REST API는 Enterprise 전용이므로 동기화는 플러그인으로 한다.
- Figma가 원본(Source of Truth)이다. 플러그인이 내보낸 결과를 PR로 반영하고, 토큰 JSON과 아이콘 원본 SVG는 손으로 고치지 않는다. 토큰 JSON이 곧 Figma 기본 export라서 따로 비교할 스냅샷이 없으므로 Drift 검사는 두지 않는다 ([ADR-0001](./adr/0001-figma-as-source-of-truth.md)).
- Figma 라이브러리(Variables, 컴포넌트, variant, Icon)는 직접 만든다. 디자인 품질보다 구조에 집중한다. 라이브러리 파일은 [gyeol-ui](https://www.figma.com/design/dXV2PHLnvNOd0h2pJwh2Db/gyeol-ui)(file key `dXV2PHLnvNOd0h2pJwh2Db`)다.
- 에이전트가 Figma 파일(Variables, 컴포넌트, Icon)을 만들거나 고칠 때는 Figma MCP `use_figma`를 쓴다. 일회성 스크립트는 저장소에 남기지 않는다.
- Figma 내보내기 플러그인(`packages/figma-plugin`)은 Community에 배포하지 않고 Figma 데스크톱 앱의 개발 플러그인으로만 쓴다.
  - 플러그인 ID는 하나이고, manifest `menu`에 명령 두 개("토큰 내보내기", "아이콘 내보내기")를 둔다. 명령마다 다른 UI를 띄운다.
  - Figma에서 GitHub 쪽으로 내보내기만 한다. Variables, 컴포넌트, Icon을 만들거나 고치는 기능은 두지 않는다.
  - UI는 React로 만들고 Figma 테마 CSS 변수(`themeColors: true`)로 스타일링한다. 빌드는 Vite 하나에 설정 두 개를 둔다. UI는 `vite-plugin-singlefile`로 HTML 파일 하나에 묶고, main은 library 모드의 IIFE로 묶는다. 타입 검사는 `tsc --noEmit`, 테스트는 Vitest로 한다.
  - 두 명령 모두 내보내기 전에 검증하고, 동기화에 쓰는 PAT로 읽은 `main`의 파일과 비교해 미리보기를 보여 준다. 변경이 없거나 위반이 있거나 PAT가 없으면 동기화를 막는다.
    - 인증 없이 읽으면 요청 한도가 IP마다 시간당 60번이다. 아이콘은 Icon마다 한 번씩 읽으므로 Icon이 늘면 "다시 읽기"를 거의 할 수 없어서 PAT로 읽는다(PAT마다 시간당 5,000번). 그래서 PAT를 저장하기 전에는 검증 결과까지만 보인다.
    - 이 저장소는 공개 저장소라 Actions 권한만 가진 PAT로도 `main`의 파일을 읽을 수 있다. 비공개 저장소라면 PAT에 Contents 읽기 권한이 더 필요하다.
  - PR은 직접 만들지 않는다. Actions 쓰기 권한 하나만 가진 fine-grained PAT로 명령마다 정해진 동기화 workflow(토큰은 `figma-sync`, 아이콘은 `figma-sync-icons`)를 `workflow_dispatch`로 실행하고, gzip과 base64로 압축한 파일과 PR 제목을 넘긴다 ([ADR-0007](./adr/0007-plugin-dispatches-sync-workflow.md)). 동기화하면 workflow 실행 링크를 보여 준다.
  - PAT 저장, PAT 확인, GitHub dispatch 코드는 두 명령이 함께 쓴다. PAT는 `figma.clientStorage`에 저장하므로 같은 플러그인 ID 안에서 한 번만 입력한다. 입력할 때 workflow 조회로 바로 확인한다. manifest의 `allowedDomains`는 `https://api.github.com` 하나다.
  - PR 제목은 사용자가 타입(`feat`/`fix`)과 설명을 입력한다. 삭제나 이름 변경이 있으면 `!`를 붙이도록 권한다.
  - 토큰 내보내기
    - Variables 스냅샷을 Figma 기본 export와 똑같은 파일로 바꾸는 변환기는 순수 함수다. 실제 Plugin API 스냅샷을 입력으로, 같은 순간의 기본 export를 기대값으로 두고 테스트한다.
    - `Primitive`(mode `default`)와 `Semantic`(mode `light`, `dark`)만 내보내고, 다른 collection이나 mode가 있으면 오류를 낸다.
    - `STRING`, `TIMING`, `EASING` 변수도 기본 export와 같은 모양(`string`, ms 단위 `duration`, CSS 문자열 `easing`)으로 쓴다. CSS 키워드가 없는 easing 프리셋(back, spring 계열, `HOLD`)은 오류를 낸다.
    - 로컬 Text Style과 Effect Style을 읽어 `Style/default.tokens.json`(DTCG `typography`, `shadow`)으로 내보낸다. 경로는 범주 뒤에 Style 이름을 붙이고, 필드 값은 바인딩한 변수 이름의 DTCG 참조로 적는다. 바인딩해야 하는 필드가 바인딩되지 않은 Style, `fontStyle`이 바인딩된 Text Style, `paragraphSpacing`이나 `paragraphIndent`가 0이 아닌 Text Style, drop shadow가 아닌 효과가 있는 Effect Style은 Style 이름과 필드 이름을 담은 오류를 내고 동기화를 막는다. 이 파일은 기본 export에 대응하는 것이 없으므로, 기대값은 Style과 바인딩한 변수의 스냅샷으로 둔다([ADR-0012](./adr/0012-plugin-exports-styles-as-composite-tokens.md)).
    - 미리보기는 토큰 단위로 비교한다. PR 제목 기본값은 `feat(tokens): Figma 토큰을 동기화한다`다.
  - 아이콘 내보내기
    - `Icons` 페이지의 컴포넌트를 `exportAsync({ format: 'SVG_STRING' })`(기본 옵션)로 내보낸다. `Icons` 페이지 밖의 컴포넌트는 무시한다.
    - 미리보기는 Icon 단위로 추가, 변경, 삭제를 보여 주고, 바뀌기 전과 후의 그림을 나란히 보여 준다. PR 제목 기본값은 `feat(icons): Figma 아이콘을 동기화한다`다.
    - 검사와 비교 규칙은 "아이콘"을 따른다.
- 토큰 쪽 플러그인 미리보기, workflow의 "변경 없음" 판단과 PR 본문은 `@gyeol-ui/figma-export`의 비교 함수 하나를 쓴다. 토큰은 collection, mode, 경로로 구분하고, 값은 표현이 아니라 의미(참조 대상, Composed Color의 대상과 투명도, 4자리로 반올림한 값)로 비교한다. 빌드 출력에 영향이 없는 것(variable id, scope `com.figma.scopes`, float 오차)만 바뀐 것은 변경이 아니므로 그런 export는 저장소에 올리지 않는다. 그래서 저장소의 id와 scope는 Figma보다 늦을 수 있고, 다른 변경과 함께 동기화될 때 따라 올라간다. 코드나 도구가 저장소의 scope를 읽게 되면 scope를 비교 대상에 넣는다.
- 동기화 workflow는 `figma-sync`(토큰)와 `figma-sync-icons`(아이콘) 두 개다. workflow 하나가 쓰는 경로는 하나다(ADR-0007). 두 workflow에 공통인 규칙은 아래와 같다.
  - `workflow_dispatch`로만 돌고 `main` ref가 아니면 실패한다. input은 `env`로 넘기고 셸에 `${{ }}`로 직접 넣지 않는다.
  - 검사가 하나라도 실패하면 PR을 만들지 않고 이유를 job 출력에 남긴다.
  - 통과하면 `gyeol-ui-bot` App 토큰으로 고정 브랜치에 `main` 기준 커밋 하나를 강제로 올리고 PR을 열거나 갱신한다. PR 본문(변경 목록)은 workflow가 비교 함수로 직접 계산한다.
  - 검증과 PR 본문 계산은 `packages/figma-export/scripts/` 아래의 진입 함수(input 문자열과 PR 제목 → 검증 결과, 파일, PR 본문) 하나로 묶는다. YAML에는 그 함수를 부르는 일과 git/GitHub 호출만 둔다. 스크립트는 Node로 바로 돌리고(빌드하지 않는다), 같은 패키지의 `src`를 상대 경로로 읽는다.
- `figma-sync`는 `packages/tokens/tokens/` 아래만 쓰고, 고정 브랜치는 `figma/sync-tokens`다. 입력이 파일 네 개인지, Figma 형식 검증을 통과하는지, PR 제목이 `(tokens)` scope의 Conventional Commit인지, `main`과 비교해 바뀐 토큰이 있는지 검사한다.
  - input은 `tokens`와 `title` 두 개다. `tokens`는 토큰 폴더 기준 파일 경로 → 파일 내용(문자열) JSON 객체를 gzip으로 압축하고 base64로 바꾼 것이다. 플러그인과 workflow는 `@gyeol-ui/figma-export`의 `encodeFileBundle`과 `decodeFileBundle`을 쓴다. 진입 함수는 `packages/figma-export/scripts/figma-sync.helper/prepare-figma-sync.ts`다.
- `figma-sync-icons`는 `packages/icons/svg/` 아래만 쓰고, 고정 브랜치는 `figma/sync-icons`다. 묶음에 없는 SVG는 지운다(Figma에서 삭제한 Icon). 아이콘 형식 검증을 통과하는지, 묶음에 Icon이 하나라도 있는지(빈 묶음은 `main`의 Icon을 모두 지우므로 막는다), PR 제목이 `(icons)` scope의 Conventional Commit인지, `main`과 비교해 바뀐 Icon이 있는지 검사한다.
  - input은 `icons`와 `title` 두 개다. `icons`는 파일 이름 → SVG 문자열 JSON 객체를 gzip으로 압축하고 base64로 바꾼 것이다. 진입 함수는 `packages/figma-export/scripts/figma-sync-icons.helper/prepare-figma-sync-icons.ts`다.
  - 쓰는 파일 이름은 input의 경로가 아니라 검증을 통과한 Icon 이름(폴더 없는 kebab-case)에 `.svg`를 붙인 것이라 폴더 밖을 쓸 수 없다. `.`으로 시작하는 파일은 쓰지도 지우지도 않는다.
  - `figma-sync`와 달리 의존성을 설치한다. 아이콘 검증과 비교가 SVGO를 쓰는데, 의존성 없이 Node로 돌리면 `svgo`를 찾지 못한다(2026-12에 확인). 설치는 `pnpm install --frozen-lockfile --filter @gyeol-ui/figma-export --prod --ignore-scripts`로 `figma-export`의 `dependencies`(SVGO와 그 의존성)만 lockfile 그대로 받고, 설치 스크립트는 돌리지 않는다. 이 job은 뒤에서 App 토큰을 만들므로 받는 코드를 줄이려는 것이다. `figma-sync`는 지금처럼 설치하지 않는다.

확인한 사실(2026-11):

- Figma Variables REST API는 읽기와 쓰기 모두 Enterprise 전용이다. 플러그인 API로는 모든 요금제에서 Variables를 다룰 수 있고, Professional은 collection당 mode가 최대 10개다.
- Figma PAT는 최대 90일 후 만료된다.
- Figma 플러그인은 manifest의 `networkAccess.allowedDomains`에 적은 도메인으로만 `fetch`할 수 있다. 플러그인 iframe의 origin은 `null`이다. `api.github.com`은 CORS를 허용하지만, GitHub OAuth device flow 엔드포인트(`github.com/login/device/code`, `/login/oauth/access_token`)는 CORS 헤더를 주지 않아 플러그인에서 쓸 수 없다.
- `figma.clientStorage`는 플러그인 ID별로 나뉜 로컬 저장소(5MB)다. 암호화되지 않는다. 문서는 보안이 아니라 안정성을 위해 분리한 것이라고 적는다.
- Plugin API Update 139(2026-09)부터 색 변수의 값으로 Composed Color(`{ color: RGB | VariableAlias, opacity: number | VariableAlias }`)를 읽고 쓸 수 있다. 투명도는 0–100이다. 2026-11에 직접 쓰고 다시 읽어 확인했다.
- 플러그인 개발과 테스트는 Figma 데스크톱 앱에서만 할 수 있다.
- `@create-figma-plugin/build`(4.0.3, 마지막 릴리스 2025-08)의 `--typecheck`는 `ts.createProgram`을 써서 TypeScript 7에서 깨진다.
- `workflow_dispatch` input은 모두 합쳐 65,535자까지이고, top-level input은 25개까지다. input 하나의 길이 제한은 문서에 없다([workflow syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions#onworkflow_dispatchinputs), [REST API](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event)). 2026-11의 토큰 파일 세 개를 gzip과 base64로 보내면 약 2,600자다.
- 저장소 ruleset은 `main`에 PR을 요구하지만 필요한 승인 수는 0개다. fine-grained PAT의 Contents 쓰기 권한으로는 API로 PR을 merge할 수 있다.

확인한 사실(2026-12):

- Figma REST API의 파일과 이미지 export(`/v1/images`)는 Professional에서도 쓸 수 있다. 하지만 Figma PAT가 최대 90일 후 만료되므로(위의 확인한 사실) 아이콘 동기화는 REST가 아니라 플러그인으로 한다.
- Plugin API `exportAsync`의 SVG 옵션 기본값은 `svgOutlineText: true`(텍스트를 `<text>`가 아니라 path로 내보냄), `svgIdAttribute: false`(레이어 이름을 id로 넣지 않음, mask와 gradient는 항상 id가 붙음), `svgSimplifyStroke: true`(inside/outside stroke를 center stroke로 근사)다(`@figma/plugin-typings` 1.143.0). 그래서 기본 옵션으로 내보내면 텍스트 레이어는 `<text>`가 아니라 path로 나와 텍스트 검사에 걸리지 않는다.

### Code Connect

Figma Dev Mode에서 Figma 컴포넌트 instance를 선택하면 gyeol-ui 코드 예시가 보이게 한다. Figma 컴포넌트마다 짝을 이루는 Code Connect template(GLOSSARY)을 저장소에 둔다.

- 방식
  - Code Connect UI가 아니라 CLI(`@figma/code-connect`)와 프레임워크와 무관한 Code Connect template 파일(`.figma.ts`)로 publish한다. UI는 property 매핑을 지원하지 않고, 프레임워크별 parser(`.figma.tsx`)는 2026-08부터 유지보수가 끝났기 때문이다.
  - `@figma/code-connect`는 루트 `devDependencies`다.
- config
  - `figma.config.json`은 저장소 루트에 하나 둔다. Professional은 active framework가 하나이고, 공식 문서도 config를 project root에 두라고 한다.
  - `label`은 `React`, `language`는 `tsx`다. `parser`는 지정하지 않는다(Code Connect template만 쓴다).
  - `include`는 `@gyeol-ui/react` 컴포넌트 폴더의 `*.figma.ts`와 `@gyeol-ui/icons` 소스의 batch JSON(`*.figma.batch.json`)이다. Icon batch template(`*.figma.batch.ts`)은 batch JSON의 `templateFile`이 가리키므로 `include`에 넣지 않는다. 넣으면 CLI가 Code Connect template으로 알아보지 못한 파일로 보고 `parse`와 `publish`가 실패한다(아래 확인한 사실).
- Code Connect template의 위치
  - 주인 패키지에 둔다. 컴포넌트의 Code Connect template은 Part 파일, 스토리, 테스트와 같은 컴포넌트 폴더에 `<컴포넌트>.figma.ts`로 둔다(`packages/react/src/button/Button.figma.ts`). Figma property를 고칠 때 함께 고칠 곳을 바로 찾게 하려는 것이다.
  - Icon batch template은 `packages/icons/src/icon.figma.batch.ts` 하나다. 아래 "Icon batch"를 따른다.
  - 빌드 entry가 아니고 어디서도 import하지 않으므로 `dist`와 npm 패키지에 들어가지 않는다.
  - `figma` 가상 module의 타입은 `@figma/code-connect/figma-types-no-require`로 준다. 기본 entry(`figma-types`)는 전역 `require`를 선언해 `@types/node`와 부딪친다. `react`의 `src/tsconfig.json`은 `*.figma.ts`를 빼고, `src/tsconfig.figma.json`이 이 타입만 넣어 따로 검사한다(`typecheck` 스크립트). `icons`도 같은 방식으로 `*.figma.batch.ts`를 `tsconfig.json`과 `src/tsconfig.json`에서 빼고 `src/tsconfig.figma.json`이 검사한다. Code Connect template은 빌드하지 않으므로 이 tsconfig에서는 `isolatedDeclarations`를 끈다.
  - oxlint는 다른 소스와 같은 설정으로 검사한다. 따로 바꾼 설정은 없다.
- 예시를 만드는 규칙(모든 Code Connect template 공통)
  - import는 컴포넌트 subpath에서 한다(`import { Button } from "@gyeol-ui/react/button"`). Icon도 subpath(`@gyeol-ui/icons/<name>`)다.
    - 사용자가 예시를 복사한 코드가 개발 중에 컴포넌트 하나의 모듈만 불러오게 하려는 것이다. Vite dev 서버처럼 번들하지 않는 환경에서는 루트 진입점이 모든 컴포넌트 모듈을 불러와 시작과 HMR이 느려진다. 배포 빌드는 ESM과 `sideEffects`로 tree-shaking되므로 번들 크기에는 차이가 없다.
    - 화면 하나에 컴포넌트를 여러 개 조립할 때(Figma ⑤) import가 컴포넌트마다 한 줄씩 생기는 것은 받아들인다. spec #234는 이 이유로 루트 import를 정했지만 #236 구현 중에 바꿨다.
  - `cva`의 `defaultVariants`와 같은 값은 예시에서 뺀다. Figma의 기본 variant가 `defaultVariants`와 같다는 규칙("Figma 컴포넌트 이름")에 기댄다. `getEnum`에서 기본값을 `undefined`로 매핑한다.
  - 값이 `true`/`false`인 VARIANT(`disabled`, `loading`)는 `true`이면 prop 이름만 쓰고(`disabled`), `false`이면 뺀다. `getEnum(name, { true: true, false: undefined })`로 읽고 `figma.helpers.react.renderProp`으로 쓴다.
  - `interaction`은 읽지 않는다("Figma 컴포넌트 이름").
  - Figma에 없는 prop(`loadingLabel`, 이벤트 핸들러, `className` 등)은 적지 않는다.
  - Figma 전용이 아닌데 Code Connect template에서 읽지 않는 property가 있으면 Code Connect template 위에 이유를 주석으로 적는다.
  - 자식 Icon은 그 Icon instance의 Code Connect 예시를 `executeTemplate().example`로 끼워 넣는다. Icon import는 Code Connect가 위로 모으고 중복을 없앤다. Icon instance에 Code Connect가 없으면 Code Connect 기본 출력을 따르고 따로 fallback을 만들지 않는다.
- Icon batch
  - Icon마다 Code Connect를 둔다. Icon batch template 하나(`icon.figma.batch.ts`)와 Icon 목록인 batch JSON(`icons.figma.batch.json`)을 쓰는 Code Connect batch 방식이다. Icon을 단독으로 선택했을 때와 Figma MCP(Figma ⑤)에서도 Icon 예시가 나오게 하려는 것이다.
  - 예시는 `import { PlusIcon } from "@gyeol-ui/icons/plus"`와 `<PlusIcon />`이다. Figma의 Icon에는 property가 없으므로 `size`, `label`, `className`은 적지 않는다. Button 안에서는 Button이 Icon 크기를 정하고 Icon은 `label`이 없으면 장식용이라 맞다. `metadata.nestable: true`로 부모 예시 안에 그대로 끼워 넣는다.
  - batch JSON의 Icon 하나는 `url`(Icon 컴포넌트(Figma)의 노드 URL), `name`(`plus`), `component`(`PlusIcon`), `importPath`(`@gyeol-ui/icons/plus`)다. Icon batch template은 `figma.batch`로 `component`와 `importPath`를 읽기만 한다. 이름 변환은 batch JSON을 만들 때 한다.
  - batch JSON은 커밋하지 않고(gitignore) publish할 때 만든다. `figma-code-connect` workflow가 Figma REST `GET /v1/files/:file_key/components`로 라이브러리 파일의 publish된 컴포넌트를 읽고, `@gyeol-ui/figma-export`의 `toIconCodeConnectBatch`가 `Icons` 페이지의 컴포넌트만 골라 이름 순 batch JSON으로 바꾼다. 스크립트(`packages/figma-export/scripts/figma-code-connect-icons.ts`)는 REST 호출과 파일 쓰기만 한다.
    - 손으로 쓰지 않는 이유: Figma에서 온 것은 손으로 편집하지 않는다([ADR-0001](./adr/0001-figma-as-source-of-truth.md)).
    - 아이콘 내보내기 플러그인이 노드 id를 보내 동기화 PR에 커밋하는 방법은 고르지 않았다. workflow 하나가 쓰는 경로는 하나라는 규칙([ADR-0007](./adr/0007-plugin-dispatches-sync-workflow.md))을 깨거나 SVG 폴더에 JSON을 섞어야 하고, 플러그인도 고쳐야 한다. Icon 목록의 변화는 이미 아이콘 동기화 PR의 SVG diff로 리뷰된다.
    - 이 결정은 되돌리기 어렵지 않아 ADR로 남기지 않는다.
  - REST는 publish된 컴포넌트만 돌려준다. 그래서 Figma에서 Icon을 더했지만 라이브러리를 publish하지 않았으면 그 Icon은 연결되지 않는다. 이름이 `.`이나 `_`로 시작해 publish에서 숨긴 컴포넌트도 빠진다.
  - `toIconCodeConnectBatch`는 응답 모양이 다르거나, `Icons` 페이지의 컴포넌트가 하나도 없거나, Icon 이름이 아이콘 이름 규칙("아이콘")을 어기면 던진다. 빈 목록이나 잘못된 목록으로 publish해 기존 연결을 덮지 않게 하려는 것이다. 이름 검사는 아이콘 원본 SVG 검사와 같은 함수를 `<Icon 이름>.svg`에 쓴다.
  - publish job은 루트 의존성만 설치하므로 스크립트는 SVGO를 불러오는 `src/index.ts` 대신 `src/to-icon-code-connect-batch.ts`를 직접 import한다. 그래서 이 파일과 그것이 부르는 파일은 SVGO에 의존하지 않는다(`IconValidationError`가 `src/@shared/`에 따로 있는 이유).
- PR 검사
  - CI의 check job이 REST 응답 fixture(`packages/figma-export/fixtures/figma-components.json`)로 batch JSON을 만든 뒤 `figma connect parse --exit-on-unreadable-files`를 돌린다. 토큰 없이 Icon batch template도 읽게 하려는 것이다. 읽을 수 없는 Code Connect template(지원하지 않는 import, `// url=` 주석 없음 등)이 있으면 실패한다. 토큰과 네트워크가 필요 없어 fork PR에서도 돈다.
  - 출력이 맞는지는 잡지 않는다. `publish --dry-run`과 `preview`는 Figma 서버를 불러 토큰이 필요하므로 PR CI에 두지 않는다. Code Connect template을 더하거나 고친 PR의 출력 확인은 [`workflow.md`](./workflow.md)의 "Code Connect template을 고치는 코드 티켓"을 따른다.
  - `parse`는 문법 오류를 잡지 않는다. 문법 오류는 typecheck가 잡는다.
- publish workflow
  - `figma-code-connect` workflow가 `main`의 Code Connect template을 `figma connect publish --exit-on-unreadable-files`로 publish한다. label과 language는 config에서 읽는다.
  - 다음에 돈다.
    - `main` push 중 `packages/react/src/**/*.figma.ts`, Icon batch template, `figma.config.json`, 이 workflow 파일, batch JSON을 만드는 스크립트와 함수가 바뀐 경우
    - `main` push 중 아이콘 원본 SVG(`packages/icons/svg/`)가 바뀐 경우. 아이콘 동기화 PR이 merge되면 새 Icon도 연결하려는 것이다
    - 수동 `workflow_dispatch`. Figma에서 라이브러리만 다시 publish했을 때 쓴다. 동기화 workflow처럼 `main` ref가 아니면 실패한다.
  - concurrency group 하나로 하나씩 돈다. 대기 중인 실행은 새 실행으로 바뀐다.
  - 루트 의존성만 lockfile 그대로 설치한다(`pnpm install --frozen-lockfile --filter gyeol-ui --ignore-scripts`). CLI는 루트 devDependency이고, Figma 토큰을 쓰는 job이라 받는 코드를 줄이려는 것이다.
  - publish 전에 batch JSON을 만든다("Icon batch"). 만들지 못하면 publish하지 않는다.
  - CLI 출력을 job 로그와 job summary에 남긴다. 실패하면 summary 제목이 "Code Connect publish 실패"다.
  - 0.x 동안 Dev Mode는 `main`의 코드를 보여 준다. 그래서 아직 npm에 배포되지 않은 prop이 잠시 보일 수 있다. 릴리스에 맞춰 publish하면 release-please 흐름에 단계가 하나 더 붙어 고르지 않았다.
- Figma access token
  - secret `FIGMA_ACCESS_TOKEN`은 저장소 관리자(Figma 팀 admin)의 Figma personal access token(Figma PAT)이다. Professional 플랜에서는 Figma CLI plan access token(PLANT)을 발급할 수 없다(Admin → Settings → Resources → Code Connect에 발급 항목이 없다).
  - scope는 `file_content:read`, `library_content:read`, `file_code_connect:write` 셋뿐이다. `library_content:read`는 Icon batch를 만드는 REST `GET /v1/files/:file_key/components`가 요구한다(Figma REST 문서).
  - Figma PAT는 최대 90일 후 만료된다("Figma"의 확인한 사실). 지금 토큰은 2027-03-04에 만료된다.
  - 갱신: 만료 전에(publish가 `403 Invalid token`으로 실패하면 바로) 같은 계정으로 Figma Settings → Security → Personal access tokens에서 위 세 scope, 만료 90일로 새 Figma PAT를 만들고, 저장소 Settings → Secrets and variables → Actions의 `FIGMA_ACCESS_TOKEN`을 덮어쓴다. `figma-code-connect`를 수동 실행해 성공하는지 보고, 옛 Figma PAT를 지운 뒤 이 문서의 만료일을 고친다.
- Professional 플랜
  - Professional 플랜은 Code Connect의 active library와 active framework가 하나씩이다. 관리자가 Admin → Settings → Resources → Code Connect에서 고른다. Library는 `gyeol-ui`(`dXV2PHLnvNOd0h2pJwh2Db`), Framework는 `React`로 지정했다.
  - publish는 label `React`로만 한다. 다른 label로 시험 publish하지 않는다. active framework가 아닌 label의 연결은 Dev Mode에 보이지 않는다.
  - 처음 publish한 뒤와 config의 `label`을 바꿀 때는 같은 화면에서 active library와 framework가 위와 같은지 확인한다.

확인한 사실(2026-12, `@figma/code-connect` 2.1.1, 직접 실행):

- 값이 `true`/`false`인 VARIANT는 `getEnum("disabled", { true: true, false: undefined })`로 읽힌다. `preview --props disabled=true`에서 `<Button disabled>`, `false`에서 prop 없음으로 나왔다. `preview --inspect`는 이 property를 Type `Variant`, Options `false | true`로 보여 준다.
- `figma connect parse --exit-on-unreadable-files`는 토큰(`FIGMA_ACCESS_TOKEN`) 없이, 바깥 네트워크 연결을 막은 상태(macOS `sandbox-exec`, `curl`이 연결 실패하는 것을 함께 확인)에서 exit 0으로 끝났다. Code Connect template에 `react`의 named import를 더하면 "Exiting due to unreadable files"로 exit 1이었다. `export default {{`처럼 문법이 틀린 파일은 exit 0이었다(TypeScript `transpileModule`로만 바꾸기 때문이다).
- config에 `parser`가 없으면 CLI가 `Using "html" parser as package.json containing no other supported web frameworks was found`를 출력하지만, Code Connect template 파일은 parser와 상관없이 읽힌다.
- `preview`는 토큰이 필요하고 Figma 서버의 노드 정보로 그린다. `--props`는 property 값만 바꾸고 레이어 보이기는 다시 계산하지 않는다. 그래서 component set(Icon 레이어가 숨겨진 기본 variant)을 가리킨 채 `showStartIcon=true`를 줘도 `getInstanceSwap("startIcon")`은 값이 없고, `findInstance("startIcon")`은 `CHILD_LAYER_NOT_FOUND`였다.
- 양쪽 Icon을 켠 Button instance를 Figma에 임시로 만들고 `// url=`을 그 instance로 바꾼 사본으로 `preview`하면 `getInstanceSwap`이 Icon instance(`plus`, `chevron-right`)를 찾았다. Icon에 Code Connect가 없어 `<Button>{/* startIcon — no Code Connect template found */}Button{/* endIcon — no Code Connect template found */}</Button>`로 나왔다. 같은 명령에 `plus`를 가리키는 로컬 Code Connect template을 함께 넘겨도 결과는 같았다. 로컬 `preview`는 중첩 instance를 publish된 연결로만 잇는다. 그래서 Button 안에 Icon 예시가 끼워지는 모습은 Icon을 publish한 뒤 Dev Mode에서 확인한다.
- oxlint(1.95)는 설정을 바꾸지 않아도 `Button.figma.ts`를 검사한다. 떠다니는 Promise를 일부러 넣으면 타입 인식 규칙 `typescript/no-floating-promises`가 error를 냈고, `import figma from "figma"`에는 아무것도 내지 않았다.
- config `include`에 `*.figma.batch.ts`를 넣으면 `parse`가 "These matched files were not recognized as template files: packages/icons/src/icon.figma.batch.ts"로 exit 1이었다. `parser`가 없어 CLI가 `html` parser를 고르고, Icon batch template은 CLI가 Code Connect template으로 보는 파일 이름(`.figma.ts` 등)에 들지 않기 때문이다. `include`에서 빼고 batch JSON만 두면 batch JSON의 `templateFile`로 Icon batch template을 찾아 Icon마다 Code Connect를 만들었다(`icons.figma.batch.json (13 components)`). batch JSON이 없으면 Icon batch template은 읽지 않는다.
- batch JSON의 Icon 하나는 parse 결과에서 `component`가 batch의 `component`(`PlusIcon`), `figmaNode`가 `url`, `templateData.nestable`이 `true`인 Code Connect 하나가 되고, Code Connect template 앞에 `globalThis['__FIGMA_BATCH'] = <그 Icon의 값>`이 붙는다.
- Icon batch를 publish한 뒤 양쪽 Icon을 켠 Button instance를 `// url=`만 바꾼 사본으로 `preview`하면 `<Button><PlusIcon />저장<ChevronRightIcon /></Button>`으로 나왔다. 앞 Icon만 켠 `secondary`·`sm`은 `<Button variant="secondary" size="sm"><SearchIcon />검색</Button>`이었다. 중첩 Icon은 publish된 Icon 연결로 이어진다. Dev Mode에서 같은 instance(`secondary`·`sm`)를 선택하면 예시 위에 `import { Button } from "@gyeol-ui/react/button"`과 `import { SearchIcon } from "@gyeol-ui/icons/search"`가 함께 나왔다. `Icons` 페이지의 `check`를 단독으로 선택하면 `import { CheckIcon } from "@gyeol-ui/icons/check"`와 `<CheckIcon />`이 나왔다.
- `preview`의 출력 표에는 `imports`가 나오지 않는다. `parse` 결과의 Code Connect template에는 그대로 들어 있다.
- `publish --dry-run`도 Figma 서버에서 노드 정보를 읽어 검증한다. 잘못된 토큰이면 `Failed to to fetch node info (403): 403 Invalid token`, 토큰이 없으면 `Couldn't find a Figma access token`을 출력하고 둘 다 exit 1이다. 그래서 `publish`도 토큰 문제로 실패하면 exit 1로 job이 실패한다.
- `pnpm install --frozen-lockfile --filter gyeol-ui --ignore-scripts`는 루트 `devDependencies`만 설치하고 워크스페이스 패키지의 `node_modules`는 만들지 않는다. 이 상태에서 `parse`와 `publish --dry-run`이 돈다(새 clone에서 확인).

## 아이콘

- Icon(GLOSSARY)은 Figma 라이브러리 `Icons` 페이지의 Icon 컴포넌트(Figma)가 원본이다. 배포 패키지 `@gyeol-ui/icons`가 그 짝인 Icon 컴포넌트(React)를 내보낸다. 동기화는 "Figma"의 아이콘 내보내기 명령과 `figma-sync-icons` workflow로 한다.
- Figma 라이브러리
  - Icon 하나는 24×24 프레임의 단일 컴포넌트다. component set과 variant는 쓰지 않는다. stroke는 outline하지 않고 그대로 둔다.
  - 처음 Icon은 Lucide에서 골라 옮겼고, 출처는 `Icons` 페이지의 텍스트 노드에 한 줄로 적는다. 플러그인은 `Icons` 페이지의 컴포넌트만 내보내므로 텍스트 노드는 내보내기에 걸리지 않는다. 더 필요한 Icon은 그 Icon을 쓰는 컴포넌트 스펙에서 Figma에 더한다.
  - Figma에서는 Icon의 색을 신경 쓰지 않는다. 빌드가 `currentColor`로 바꾼다.
- 이름 규칙
  - Figma 컴포넌트 이름은 kebab-case이고 접두어나 그룹이 없다.
  - Figma `chevron-down` → 원본 `chevron-down.svg` → React `ChevronDownIcon`. `Icon` 접미어는 `Menu` 같은 컴포넌트 이름과 부딪치지 않게 하려는 것이다.
- Icon 모델
  - Icon 하나에 드로잉 하나다. 크기별 드로잉, outline/filled 스타일, variant는 두지 않는다.
  - 단색만 지원한다. 원본의 색은 무엇이든 빌드가 `currentColor`로 바꾸고, 사용자는 글자색이나 `className`(예: `text-fg-muted`)으로 색을 정한다. `color` prop은 두지 않는다.
  - stroke는 크기와 함께 비율대로 바뀐다. `strokeWidth`와 `absoluteStrokeWidth` 같은 prop은 두지 않는다.
  - 기본 `width`/`height`는 `1em`이라 주변 글자 크기를 따른다. `size?: number | string`을 받고, `className`(예: `size-4`)으로 크기를 정해도 된다.
  - 접근성: `label`이 없으면 장식용으로 보고 `aria-hidden="true"`와 `focusable="false"`를 붙인다. `label`이 있으면 `role="img"`와 `aria-label`을 붙인다. SVG `<title>`은 쓰지 않는다.
  - 나머지 SVG 속성과 ref는 루트 `<svg>`에 넘긴다. React 18을 지원하므로 `forwardRef`로 감싼다.
  - 공통 동작은 모두 `createIcon` 하나에 있다. Icon 하나의 모양은 데이터(정리한 SVG의 요소 목록)이고, Icon마다 생성되는 모듈은 이 데이터를 `createIcon`에 넘기기만 한다. `createIcon`과 `IconProps`는 공개 API다.
- `@gyeol-ui/icons` 패키지
  - peer는 `react >=18`이다. 다른 gyeol-ui 배포 패키지에 의존하지 않는다("구조").
  - 원본은 Figma에서 내보낸 SVG 그대로이고 `packages/icons/svg/`에 커밋한다. 손으로 편집하지 않는다. 정리는 빌드에서 하므로, 정리 방식을 바꿔도 Figma에서 다시 내보낼 필요가 없다.
  - 빌드 순서: (1) `@gyeol-ui/figma-export`의 검사 함수로 원본 SVG를 검증한다. (2) SVGO 4로 정리하고 색을 `currentColor`로 바꾼다. (3) 자체 생성 스크립트(템플릿 문자열)로 Icon마다 모듈을 만든다. (4) tsdown unbundle로 Icon 하나가 파일 하나가 되게 빌드한다.
  - 생성한 모듈은 저장소에 커밋하지 않는다(gitignore).
  - SVGR은 쓰지 않는다 ([ADR-0009](./adr/0009-no-svgr-for-icons.md)).
  - `sideEffects: false`다. 공개 subpath는 `.`(모든 Icon과 `createIcon`, `IconProps`의 named export)와 `./*`(Icon 하나, 예: `@gyeol-ui/icons/chevron-down`) 둘이다. 다른 패키지와 같은 관례로 `./package.json`도 노출한다. `./*` 패턴이 `package.json` 요청을 가로채지 않도록 정확한 키로 둔다.
  - 패키지 `LICENSE`에 gyeol-ui MIT와 함께 Lucide ISC 고지와 Feather MIT 고지(Feather에서 온 Icon)를 넣는다.
  - Storybook 아이콘 갤러리 스토리를 패키지 안에 둔다. 모든 Icon을 이름과 함께 격자로 보여 주고, `size`, `label`, 색(`className`) controls를 둔다.
- 아이콘 검사와 비교는 `@gyeol-ui/figma-export`의 순수 함수다. 입력은 "경로 → SVG 문자열" 묶음이고, 플러그인, workflow, icons 빌드가 함께 쓴다(ADR-0008과 같은 이유).
  - 검사 규칙. 어기면 빌드가 실패한다.
    - 루트 크기와 viewBox는 24×24다.
    - 허용하는 요소는 `path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `g`뿐이다. 텍스트, 이미지, gradient, mask, filter, clipPath 등은 허용하지 않는다.
    - fill과 stroke에 쓰인 색은 하나뿐이다.
    - 파일 이름은 kebab-case이고 서로 겹치지 않는다. `.`으로 시작하는 파일은 Icon으로 보지 않는다.
  - 토큰 쪽과 같은 모양으로, 던지는 함수와 `{ ok: false, violations }`를 돌려주는 safe 함수를 함께 둔다. 위반을 사용자에게 보여 주는 경계(플러그인, workflow 진입)는 safe 함수를, 빌드는 던지는 함수를 쓴다.
  - 비교는 Icon 단위로 추가, 변경, 삭제를 계산한다. 변경 여부는 원본 문자열이 아니라 SVGO로 정리한 결과로 판단하므로, 속성 순서나 float 오차만 다른 export는 변경이 아니다. 이름 변경은 삭제 하나와 추가 하나로 보인다.

확인한 사실(2026-12):

- SVGR(`@svgr/core`)의 마지막 릴리스는 8.1.0(2023-08-15)이고 SVGO 3에 묶여 있다. SVGO 4로 옮기는 PR은 2024년부터 merge되지 않았다. SVGO는 4.1.0이다.
- Lucide, Octicons, Radix Icons는 SVGR 없이 자체 생성기를 쓴다. Octicons는 Figma 플러그인으로 PR을 열고, SVG만 커밋하고 생성한 TSX는 gitignore한다.
- Lucide에서 Feather 파생 Icon(`check`, `x`, `chevron-*`, `search`, `plus`, `minus`, `info` 등)은 MIT이고, 나머지는 ISC다. Feather 이후 이름이 바뀐 Icon(`circle-alert`, `circle-check`)은 Lucide LICENSE 목록에서 원래 이름(`alert-circle`, `check-circle`)으로 찾는다.

## Storybook

- `apps/storybook`(private `@gyeol-ui/storybook`)에서 `@storybook/react-vite`로 구성한다. 스토리는 CSF 3으로 쓴다.
- docgen은 기본값 `react-docgen`을 둔다(controls가 쓴다). `react-docgen-typescript`는 TypeScript 7.0에서 쓸 수 없다.
- 컴포넌트 클래스는 `@tailwindcss/vite`로 생성한다. preview CSS는 `tailwindcss`와 `@gyeol-ui/tailwind`를 import하고, `packages/react`의 소스(`src`)를 `@source`로 스캔한다. 사용자처럼 `@gyeol-ui/react/tailwind.css`(`dist` 스캔)를 쓰지 않는 것은 `react`를 빌드하지 않아도 dev에서 클래스가 바로 반영되게 하려는 것이다. `dist` 경로는 Vite와 `@tailwindcss/postcss`에서 따로 확인한다("컴포넌트 스타일"의 확인한 사실).
- 컴포넌트 사용법 문서는 배포된 Storybook에 둔다. 컴포넌트마다 MDX 한 장(`<컴포넌트>.mdx`)을 쓰고, 쓰는 규칙은 [코딩 규칙](./coding-standards.md)의 "컴포넌트 문서"를 따른다. 패키지 README는 설치와 설정만 맡는다("컴포넌트 문서의 위치").
- autodocs는 켜지 않는다. 공개 props 타입이 `extends Base.Part.Props, VariantProps`라서, 다른 패키지의 타입과 유틸리티 타입을 풀지 못하는 `react-docgen`으로는 props 표가 거의 비거나 틀리게 나오고(컴포넌트가 생기기 전이라 직접 확인하지는 않았다), 페이지 순서도 고정되기 때문이다.
- 토큰 스토리는 컴포넌트가 아니므로 `apps/storybook/src/tokens/`에 둔다. 공개 토큰 목록에서 생성하고, 공개 API가 아닌 Primitive 색은 보여주지 않는다.
- 툴바에서 Color Scheme을 `system` / `light` / `dark`로 바꾼다. `system`은 `<html>`의 `data-color-scheme`을 지우고, 나머지는 그 값을 설정한다.
- `main`에 push될 때마다 GitHub Pages로 배포한다.

### 컴포넌트 문서의 위치

- 문서 사이트는 Phase 1에서 만들지 않는다(로드맵 "전 단계에 걸쳐"). 만들게 되면 Storybook MDX의 내용을 옮긴다.
- `@gyeol-ui/react` README: 설치, peer, Tailwind 설정 세 줄(`@source` 대안 경로 포함), 자기 `cn` 만드는 법, 컴포넌트 목록(이름과 Storybook 문서 링크). 컴포넌트별 사용법은 적지 않는다.
- Storybook MDX: 컴포넌트별 사용법, 예제, Part별 variant props와 State Attribute 목록.
- Base UI에서 그대로 통과시키는 props는 다시 설명하지 않고 Part마다 Base UI API 문서로 링크한다. Base UI가 prop을 더하거나 뺄 때마다 우리 문서를 고치지 않게 하려는 것이다. 직접 적는 것은 gyeol-ui가 더한 것(variant props), Part별 State Attribute 목록(Base UI에서 받은 것 포함), 동작이 Base UI와 다른 점뿐이다.
- 참고 구현(Base UI, Radix, React Aria, Ark UI)은 모두 문서 사이트(MDX)에 사용법을 두고 패키지 README에는 설치와 링크만 둔다.

확인한 사실(2026-11):

- Storybook 안정판은 10.6.9이고, 11.0.0-rc.1이 2026-11-26에 나왔다. CSF Next(CSF factories)는 아직 preview 단계다.
- TypeScript 7.0에는 클래식 JS API(`ts.createProgram`)가 없다. `react-docgen-typescript`를 쓰는 Vite 플러그인은 peer에서 7.0.x를 제외하고 7.1부터 다시 받는다. 기본 `react-docgen`은 Babel 파서라 TypeScript 컴파일러가 필요 없다.
- `@storybook/addon-themes`(10.6)의 `withThemeByDataAttribute` API 문서에는 테마 이름과 속성 값의 대응만 있고, 속성을 지우는 선택지는 없다(직접 실행해 보지는 않았다).
- `@storybook/addon-vitest`(10.6)는 Vitest 4와 5를 지원하고, 브라우저 모드(Playwright chromium)로 스토리를 테스트한다.

확인한 사실(2026-12, Storybook 10.6.9, `@storybook/addon-vitest` 10.6.9, Vitest 5.1.2, 직접 실행):

- `tags: ['!dev']`를 붙인 스토리는 dev 사이드바에 보이지 않고, `storybookTest()`의 기본 tags 설정(`include: ['test']`)에서 테스트된다. `index.json`에는 `dev` 없이 `test` 태그로 들어 있고, `iframe.html?id=...`로 직접 열 수 있다.
- `vitest.setup.ts`(`setProjectAnnotations`) 없이도 `main.ts`의 `addons`에 `@storybook/addon-a11y`를 두면 `preview.ts`의 `a11y.test: 'error'`로 axe 위반 스토리가 실패한다(이름 없는 버튼으로 `button-name` 위반을 확인했다).

## 품질

- 컴포넌트의 동작은 컴포넌트마다 `<컴포넌트>.test.tsx`에서 테스트한다. 스토리 `play`로 동작을 검증하지 않는다. 스토리가 문서이자 axe 검사 대상으로 남고, 테스트에서 `describe.each`, `rerender`, `unmount`, fake timer를 쓸 수 있게 하려는 것이다. 쓰는 규칙은 [코딩 규칙](./coding-standards.md)의 "컴포넌트 테스트와 스토리"를 따른다.
- `.test.tsx`는 Vitest 브라우저 모드(Playwright chromium) 하나에서 돌린다. focus 이동, pointer, 위치 계산을 jsdom의 흉내가 아니라 실제 브라우저에서 보려는 것이다. 순수 함수 테스트(`*.test.ts`)는 node에서 돌리므로 `react`의 Vitest project는 node와 chromium 둘이다.
- Storybook Vitest addon으로 모든 스토리를 chromium에서 그리고 axe를 돌린다. `apps/storybook`의 `test` 스크립트로 돌기 때문에 `pnpm check`에 들어간다. 이 addon과 `react`의 `.test.tsx`가 chromium을 쓰므로 CI의 check job은 `pnpm install` 다음에 `playwright install chromium`을 실행하고, 브라우저는 캐시하지 않는다(Playwright 문서가 권하지 않는다). `--with-deps`는 붙이지 않는다. 필요한 시스템 라이브러리는 runner 이미지에 이미 있고, `--with-deps`가 apt로 더 받는 다국어 폰트 때문에 apt 미러가 느릴 때 설치가 17분까지 걸렸기 때문이다. 로컬에서는 처음 한 번 직접 설치한다.
- React 18은 `ci.yml`의 별도 job `react-18`에서 모든 PR마다 검사한다. `pnpm-workspace.yaml`의 `overrides`로 `react`, `react-dom`, `@types/react`, `@types/react-dom`을 18로 바꾼다. 이 변경은 runner의 작업 복사본에만 하고, 커밋된 lockfile을 바탕으로 overrides가 바꾼 의존성만 다시 풀어 설치한다(`--no-frozen-lockfile`). 저장소에는 React 18용 lockfile을 두지 않는다. 설치한 뒤 `react`와 `react-dom`이 18.x인지 확인하고, `@gyeol-ui/react`의 `test`와 `typecheck`만 돌린다. 스토리(axe)는 React 19에서만 돈다. 접근성 트리는 React 버전과 상관없고, 버전마다 달라질 수 있는 것은 동작이기 때문이다. 로컬의 `pnpm check`는 React 19만 돌린다.
- 시각 회귀 테스트는 외부 SaaS 없이 Playwright 스크린샷을 GitHub Actions에서 직접 돌린다.
- 접근성은 두 겹으로 자동 검증한다:
  - 개발 중에는 Storybook a11y addon으로 확인한다.
  - CI에서 모든 스토리에 axe를 돌리고, 위반이 있으면 실패 처리한다. `preview.ts`에 `a11y.test: 'error'`를 전역으로 둔다. 기본값 `'todo'`로는 실패하지 않는다. 키보드 동작과 ARIA는 `.test.tsx`에서 검사한다.
- 스크린 리더 수동 체크리스트는 두지 않는다. 동작과 DOM은 실제 스크린 리더로 확인하는 Base UI를 따르고(ADR-0013), 컴포넌트마다 수동으로 확인하기에는 범위가 넓기 때문이다. 나중에 필요해지면 그때 더한다.
- 스크린 리더는 Phase 1을 마칠 때 한 번 체험한다. 검증이 아니라 학습이므로 어떤 스펙도 이것에 막히지 않는다.
  - `ready-for-human` 티켓 하나로, 배포된 Storybook에서 Button, Switch, Dialog를 VoiceOver(macOS, Safari)와 TalkBack(Android 기기, Chrome)으로 들어 본다. 티켓 본문에 기기에서 스토리를 여는 방법과 조작법을 적는다.
  - VoiceOver iOS는 기기가 없어 뺀다. NVDA와 JAWS도 넣지 않는다.
  - 체험한 것은 사람이 들은 것을 바탕으로 에이전트가 학습 노트(`docs/learning/`)로 남기고, 이상하다고 느낀 것은 이슈로 만든다.
  - 스크린 리더 출력 자동화(Guidepup, `@guidepup/virtual-screen-reader`)는 넣지 않는다. VoiceOver는 GitHub Actions macOS runner에서 불안정해 Base UI도 CI에서 돌리지 않고, 가상 스크린 리더는 `.test.tsx`의 ARIA 검사와 겹친다.

## 릴리스

- 0.x로 시작하고, Phase 2를 마치면 1.0을 출시한다.
- Conventional Commits를 쓰고, release-please manifest 모드로 패키지별 버전을 관리한다. 설정은 루트의 `release-please-config.json`과 `.release-please-manifest.json`이다.
  - 배포 패키지(`tokens`, `tailwind`, `icons`, `react`)를 릴리스 PR 하나로 묶는다. 커밋은 패키지 경로로 걸러져 그 패키지의 CHANGELOG에만 실린다.
  - 첫 버전은 `initial-version`으로 `0.1.0`이다. manifest의 시작 버전 `0.0.0`은 릴리스 태그가 없어서 쓰이지 않는다.
  - 0.x에서 breaking과 feat은 minor를, fix는 patch를 올린다(`bump-minor-pre-major`). 1.0은 `release-as`로 직접 정한다.
  - `node-workspace` 플러그인을 쓴다. tokens가 릴리스되면 tailwind도 patch로 올라간다. tailwind는 tokens에 `workspace:*`로 의존하고, pnpm이 배포할 때 정확한 버전으로 바꾼다. tailwind 클래스가 토큰 이름을 그대로 쓰기 때문이다(ADR-0005). icons는 tokens에 의존하지 않으므로 함께 오르지 않는다. icons가 릴리스되면 react도 patch로 올라간다(`dependencies`로 의존하므로).
  - 태그는 npm 관례대로 `@gyeol-ui/<패키지>@<버전>`이다.
  - 새 배포 패키지는 첫 릴리스 직전에 release-please 대상에 더한다. 릴리스 PR이 하나로 묶여 있어서, 일찍 더하면 다른 패키지가 릴리스될 때 미완성 패키지가 함께 배포되기 때문이다. 그 전까지 `private`는 붙이지 않는다. publish job은 릴리스된 경로만 배포한다.
  - 첫 배포는 사람 티켓 하나로 이어서 한다. release-please에 더하는 PR이 merge되어 릴리스 PR이 열리면, placeholder `0.0.0`을 직접 배포하고, trusted publisher를 등록하고, 2일 안에 릴리스 PR을 merge한다(아래 "확인한 사실"). icons가 이 순서로 배포됐다(#120, #110).
  - `react`는 첫 컴포넌트(Button) 스펙의 마지막에 `0.1.0`으로 처음 배포한다.
  - `react`는 `tailwind`에 peer(`workspace:^`)로 의존한다. 플러그인을 `{ "type": "node-workspace", "updatePeerDependencies": true }`로 두어 tailwind가 릴리스되면 react도 patch로 함께 릴리스되게 한다. 기본값(`false`)에서는 peer가 의존 그래프에 들어가지 않아, tailwind가 0.x minor로 올라도 배포된 react의 peer 범위(`^0.<이전>`)가 그대로 남아 사용자에게 peer 경고가 난다. 지금은 react가 tailwind를 `devDependencies`에도 두어 `false`여도 함께 오르지만, 그 devDependency가 빠져도 함께 릴리스되도록 `true`로 둔다. 범위가 좁아지는데 patch로 표시되는 것은 받아들인다.
  - squash 커밋에는 PR 제목만 담는다([workflow](./workflow.md) "6. merge"). release-please가 커밋 본문을 읽지 않게 해서, 본문 때문에 커밋이 CHANGELOG에서 빠지거나 버전이 잘못 오르지 않게 하려는 것이다. PR 본문은 커밋 제목의 `(#번호)`로 찾는다.
  - 이미 `main`에 들어간 커밋의 CHANGELOG 항목은 merge된 PR 본문에 `BEGIN_COMMIT_OVERRIDE` 블록을 넣어 고친다.
- `.github/workflows/release.yml`이 `main` push마다 돈다.
  - release job은 GitHub App(`gyeol-ui-bot`) 토큰으로 release-please를 실행해 릴리스 PR을 열거나 고친다. 릴리스 PR에서도 필수 검사가 돌게 하려는 것이다.
  - publish job은 릴리스가 만들어졌을 때만 environment `npm`(배포 브랜치 `main`)에서 돈다. 이 job에만 `id-token: write`를 주고, 릴리스된 패키지만 빌드해 `pnpm publish`로 배포한다. npm token은 쓰지 않고 trusted publishing(OIDC)으로 배포하며 provenance가 붙는다. 테스트는 릴리스 PR의 CI가 이미 돌렸으므로 다시 돌리지 않는다.
  - 배포는 사람이 릴리스 PR을 merge하는 것으로 시작한다. 로컬에서 버전을 고치거나 publish하지 않는다.
- deprecation은 minor에서 경고하고 major에서 제거한다. 제거할 때는 codemod를 제공한다.

확인한 사실(2026-11):

- npm trusted publishing(OIDC)은 정식 기능이다. 쓰기 가능한 granular token은 최대 90일이다.
- trusted publisher는 이미 npm에 있는 패키지에만 등록할 수 있다. 그래서 두 패키지의 placeholder `0.0.0`을 사람이 먼저 배포했다.
- trusted publisher는 등록하고 2일 안에 첫 publish가 성공하지 않으면 만료된다.
- pnpm 12(12.15.0부터)는 trusted publishing의 OIDC 토큰 교환과 provenance를 직접 처리한다. `npm publish`는 `workspace:*`를 바꾸지 않는다.
- release-please-action은 v5(2026-04-22)다.
- `GITHUB_TOKEN`으로 만든 PR은 다른 워크플로를 실행하지 않는다.
- release-please(17.11)는 manifest의 버전에 해당하는 태그를 찾지 못하면 첫 릴리스로 보고 `initial-version`(기본 `1.0.0`)을 쓴다. 직접 `--dry-run`으로 확인했다.
- release-please는 squash 커밋 본문 전체를 Conventional Commit으로 파싱한다. 본문 파싱이 실패하면 커밋 전체를 버려 CHANGELOG에서 빠진다. #41은 본문의 `compile(entry.css + formatTheme(FIXTURE), …)` 줄에서 `unexpected token '('`로 실패했다. PR #41 본문에 `BEGIN_COMMIT_OVERRIDE`로 제목만 넣자 CHANGELOG에 실렸다(둘 다 직접 `--dry-run`으로 확인). 이 실패는 release-please #2936(2026-10-16 merge)에서 고쳐졌지만 아직 릴리스되지 않았다.
- release-please(17.11)는 커밋 메시지와 별개로 merge된 PR의 현재 본문에서 `BEGIN_COMMIT_OVERRIDE`를 찾고, 있으면 그 뒤의 글(`END_COMMIT_OVERRIDE`까지)을 커밋 메시지 대신 쓴다(`src/commit.ts`의 `preprocessCommitMessage`). 설명하려고 이 단어를 쓴 본문도 해당한다. #60 본문에서 이 경우를 발견해 고쳤다.
- release-please `node-workspace` 플러그인이 `workspace:` 프로토콜을 지우던 버그는 고쳐졌다(release-please PR #2281).

확인한 사실(2026-12, release-please `main`, [조사](https://github.com/gyeol-ui/gyeol-ui/issues/145)):

- `node-workspace`는 `dependencies`, `devDependencies`, `optionalDependencies`만 의존 그래프에 넣고, `peerDependencies`는 `updatePeerDependencies: true`일 때만 넣는다(v16.4.1에 추가).
- 의존 대상이 올라서 함께 오르는 패키지는 의존 대상의 변경 종류와 상관없이 patch로 오른다. 자기 커밋으로 이미 릴리스 후보면 그 버전을 쓴다.
- `workspace:` 같은 프로토콜 버전은 고쳐 쓰지 않는다(v16.12.0부터). pnpm이 publish할 때 `peerDependencies`의 `workspace:^`도 `^<그 시점 버전>`으로 바꾼다.
- `updatePeerDependencies`가 `false`여도 peer가 CHANGELOG의 "workspace dependencies were updated"에 찍히는 열린 이슈가 있다(googleapis/release-please#2610).

확인한 사실(2026-12, release-please 17.11.2, 직접 `--dry-run`, #212):

- `react`가 `tailwind`를 `devDependencies`(`workspace:*`)에도 두면, `updatePeerDependencies`가 `false`여도 tailwind가 릴리스될 때 react가 patch로 오른다. devDependency를 뺀 브랜치에서는 `true`일 때만 오른다.
