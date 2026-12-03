# @gyeol-ui/storybook

gyeol-ui의 Design Token과 컴포넌트를 보여 주는 Storybook 앱입니다. npm에 배포하지 않는 private 패키지입니다.

`main`에 push될 때마다 `.github/workflows/storybook-pages.yml`이 빌드해 [GitHub Pages](https://gyeol-ui.github.io/gyeol-ui/)에 배포합니다.

## 실행

`@gyeol-ui/tokens`의 빌드 결과(`tokens.css`, `tokens.json`)와 `@gyeol-ui/icons`가 생성한 Icon 모듈(`packages/icons/src/generated/`)을 읽으므로, 처음에는 저장소 루트에서 한 번 빌드합니다.

```sh
pnpm build
pnpm --filter @gyeol-ui/storybook dev
```

http://localhost:6006 에서 봅니다.

| 스크립트 | 하는 일 |
|---|---|
| `dev` | 로컬 Storybook을 6006 포트로 띄운다 |
| `build` | 정적 Storybook을 `storybook-static/`에 만든다 |
| `test` | 토큰을 범주별로 나누는 함수의 테스트(node)와, 모든 스토리를 chromium에서 그려 axe를 돌리는 테스트를 Vitest로 돌린다 |
| `typecheck` | 타입 검사 |

## 토큰 스토리

`Tokens` 아래에 범주마다 스토리가 하나씩 있습니다.

| 스토리 | 보여 주는 Token | 미리보기 |
|---|---|---|
| Color | Semantic 색 전부(`alpha` 그룹 포함) | 견본 |
| Spacing | `spacing.*` | 해당 길이의 막대 |
| Radius | `radius.*` | 해당 반경의 상자 |

Token마다 이름(경로), CSS 변수, `getComputedStyle`로 읽은 계산된 값이 보입니다. 공개 API가 아닌 Primitive 색은 보여 주지 않습니다.

스토리는 공개 토큰 목록(`@gyeol-ui/tokens/tokens.json`)에서 생성하므로, 토큰이 추가되거나 바뀌어도 스토리를 고치지 않습니다. 범주를 정할 수 없는 토큰(모르는 `type`이나 범주)이 생기면 `src/tokens/@shared/group-tokens-by-category.ts`가 실패하고, `src/tokens/public-tokens.test.ts`가 CI에서 이를 잡습니다.

## 아이콘 스토리

`Icons` 스토리는 `packages/icons/src/IconGallery.stories.tsx`에 있습니다. 모든 Icon을 이름과 함께 격자로 보여 주고, `size`, `label`, `className`(색) controls가 있습니다. Icon이 없으면 안내 문구를 보여 줍니다. 이 앱은 아이콘 스토리를 빌드하기 전에 turbo가 Icon 모듈을 생성하도록 `@gyeol-ui/icons`에 의존합니다.

## 스토리 위치

앱 안의 `src/**/*.stories.tsx`와 모든 패키지의 `packages/*/src/**/*.stories.tsx`, 컴포넌트 문서 `packages/*/src/**/*.mdx`를 모읍니다.

스토리를 읽는 패키지(`@gyeol-ui/icons`, `@gyeol-ui/react`)는 이 앱의 의존성에 둡니다. 그래야 그 패키지의 스토리나 컴포넌트만 바뀐 PR에서도 turbo가 캐시를 쓰지 않고 스토리 테스트(axe)와 빌드를 다시 돌립니다.

## 접근성 검사(axe)

`test`는 `@storybook/addon-vitest`로 모든 스토리를 chromium에서 그리고, `@storybook/addon-a11y`로 axe를 돌립니다. `.storybook/preview.ts`에 `a11y.test: 'error'`를 전역으로 두어, 위반이 하나라도 있으면 `test`가 실패하고 `pnpm check`와 CI가 실패합니다. 처음 한 번은 브라우저를 설치합니다.

```sh
pnpm --filter @gyeol-ui/storybook exec playwright install chromium
```

규칙을 꺼야 하는 스토리는 그 스토리의 `parameters.a11y.config.rules`에서 규칙 하나씩 `enabled: false`로 끄고 이유를 주석으로 남깁니다. `a11y.test: 'off'`로 스토리 전체를 빼지 않습니다.

`tags: ['!dev']`를 붙인 스토리는 사이드바에 보이지 않지만 이 테스트에는 들어갑니다. `@gyeol-ui/react`의 임시 fixture 스토리가 그렇습니다.

## 컴포넌트 클래스

`@tailwindcss/vite`가 `.storybook/preview.css`에서 Tailwind와 `@gyeol-ui/tailwind`를 읽고, `packages/react/src`를 `@source`로 스캔해 컴포넌트 클래스를 생성합니다. `@gyeol-ui/react`를 빌드하지 않아도 dev에서 클래스를 고치면 바로 반영됩니다.
