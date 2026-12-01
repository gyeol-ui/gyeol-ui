# 조사: Storybook Vitest addon, axe, React 18 테스트

이슈 [#134](https://github.com/gyeol-ui/gyeol-ui/issues/134)의 조사 결과다. 지도 [#130](https://github.com/gyeol-ui/gyeol-ui/issues/130)의 하위 티켓이다. 사실만 적고 추천은 하지 않는다. 직접 확인하지 못한 내용은 **(미확인)**으로 표시한다.

조사일: 2026-12-01

## 기준 버전

npm registry(`npm view`)에서 2026-12-01에 확인한 최신 안정판이다. 이 저장소에 이미 있는 버전은 따로 적는다.

| 패키지 | 최신 | 이 저장소 | 주요 peer |
| --- | --- | --- | --- |
| `storybook` | 10.6.10 | 10.6.9 | — |
| `@storybook/react-vite` | 10.6.10 | 10.6.9 | `react`/`react-dom` `^16.8.0 \|\| ^17.0.0 \|\| ^18.0.0 \|\| ^19.0.0`, `vite` `^5 \|\| ^6 \|\| ^7 \|\| ^8` |
| `@storybook/addon-vitest` | 10.6.10 | 없음 | `vitest`/`@vitest/browser`/`@vitest/browser-playwright` `^4.0.0 \|\| ^5.0.0` |
| `@storybook/addon-a11y` | 10.6.10 | 없음 | dependency `axe-core` `^4.2.0` |
| `vitest`, `@vitest/browser`, `@vitest/browser-playwright` | 5.1.2 | `vitest` 5.1.2 | `@vitest/browser-playwright`의 `playwright` peer는 `*` |
| `playwright` | 1.65.1 | 없음 | engines `node >=20` |
| `axe-core` | 4.14.1 | 없음 | — |
| `@testing-library/react` | 16.3.3 | 없음 | `react`/`react-dom` `^18.0.0 \|\| ^19.0.0`, `@testing-library/dom` `^10.0.0` |
| `@testing-library/dom` | 10.4.2 | 없음 | — |
| `@testing-library/user-event` | 14.6.13 | 없음 | `@testing-library/dom` `>=7.21.4` |
| `vitest-browser-react` | 2.3.0 | 없음 | `react` `^18.0.0 \|\| ^19.0.0`, `vitest` `^4.0.0 \|\| ^5.0.0` |
| `jsdom` | 31.0.1 | 없음 | engines `node ^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` |
| `react` | 19.3.1 (`latest`), 18 라인 최신 18.3.1 | 19.3.1 | — |

`storybook` 10.6.10 자체는 `@testing-library/dom` `^10.4.1`, `@testing-library/user-event` `^14.6.3`, `@testing-library/jest-dom` 6.9.1을 dependency로 가진다(`storybook/test`가 이것을 다시 내보낸다).

Storybook 출처는 태그 `v10.6.10`(커밋 `faf4fd8abe2ca638c7a3693bca7b666f404e2bcf`)의 저장소 파일이다. 문서 사이트는 "Version 10.6"으로 표시된다.

## 1. `@storybook/addon-vitest`로 스토리를 테스트로 돌리기

### 설치와 설정

- 설치 명령은 `npx storybook add @storybook/addon-vitest`이다. addon을 등록하고, Vitest와 브라우저 모드(Playwright Chromium)를 설정하고, 필요하면 Playwright 브라우저 바이너리 설치를 묻는다. [Vitest addon 문서](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon), [원본 mdx](https://github.com/storybookjs/storybook/blob/v10.6.10/docs/writing-tests/integrations/vitest-addon/index.mdx)
- 요구 사항: Vite 기반 Storybook framework(`react-vite` 등), Vitest ≥ 3.0, MSW를 쓴다면 ≥ 2.0. (같은 문서)
- 기존 Vitest 테스트가 있으면 Vitest ≥ 4.0에서는 별도 [test project](https://vitest.dev/guide/projects)로 나누라고 적혀 있다. (같은 문서, Manual setup)
- 자동 설정이 만드는 Vitest 4+ 설정 템플릿([`vitest.config.4.template.ts`](https://github.com/storybookjs/storybook/blob/v10.6.10/code/addons/vitest/templates/vitest.config.4.template.ts))은 다음과 같다. `setupFiles`가 없다.

```ts
export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          storybookTest({ configDir: path.join(dirname, 'CONFIG_DIR') }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
```

- 문서의 예시 snippet([`vitest-plugin-vitest-config.md`](https://github.com/storybookjs/storybook/blob/v10.6.10/docs/_snippets/vitest-plugin-vitest-config.md))은 `setupFiles: ['./.storybook/vitest.setup.ts']`를 두지만, 문서 본문은 그 파일 내용을 보여주지 않는다.
- 소스 기준으로 `setupFiles`는 없어도 된다. `storybookTest` 플러그인은 사용자 setup file 중 config 디렉터리 안에 있고 `setProjectAnnotations` 문자열을 담은 파일이 없으면, 내부 setup file `@storybook/addon-vitest/internal/setup-file-with-project-annotations`를 넣어 `.storybook/preview`와 addon의 preview annotation을 자동으로 적용한다. [`vitest-plugin/index.ts`](https://github.com/storybookjs/storybook/blob/v10.6.10/code/addons/vitest/src/vitest-plugin/index.ts) L368-399, [`vitest-plugin/utils.ts`](https://github.com/storybookjs/storybook/blob/v10.6.10/code/addons/vitest/src/vitest-plugin/utils.ts) `requiresProjectAnnotations`, [`setup-file-with-project-annotations.ts`](https://github.com/storybookjs/storybook/blob/v10.6.10/code/addons/vitest/src/vitest-plugin/setup-file-with-project-annotations.ts). 로컬 실험(아래)에서 setup file 없이 a11y annotation이 적용되는 것을 확인했다.
- `storybookTest` 옵션: `configDir`(기본 `.storybook`), `storybookScript`, `storybookUrl`(기본 `http://localhost:6006`, 실패 메시지의 스토리 링크에 쓴다), `tags`(`include` 기본 `['test']`, `exclude`, `skip`), `disableAddonDocs`(기본 `true`), `initialGlobals`(project마다 global 값을 고정한다. 문서 예시는 light/dark project를 둘 만든다). (Vitest addon 문서, API 절)
- 어떤 스토리를 테스트할지는 tags로 정한다. 기본은 `test` tag가 붙은 스토리를 모두 돌린다. `exclude`된 스토리는 결과에 세지 않고, `skip`된 스토리는 돌리지 않지만 결과에 센다. 같은 tag가 `include`와 `exclude`에 모두 있으면 `exclude`가 이긴다. (같은 문서)
- 테스트 이름은 스토리 export 이름이고, 스토리의 `name`으로 바꿀 수 있다. (같은 문서, FAQ)
- root config의 test 설정(`setupFiles`, `environment` 등)은 `extends: true`인 Storybook project에도 상속된다. 문서는 단위 테스트 전용 설정을 단위 테스트 project 안으로 옮기라고 적는다. coverage는 global 옵션이라 `extends: false`로도 분리되지 않는다. (같은 문서, "How do I isolate Storybook tests from others?")

### `play` 함수로 상호작용 테스트 쓰기

[Interaction tests 문서](https://storybook.js.org/docs/writing-tests/interaction-testing)(10.6):

- `expect`, `fn`은 `storybook/test`에서 가져온다. `canvas`, `userEvent`, `args`, `mount`, `step`은 `play` 함수의 context 인자로 받는다.
- `canvas`의 query는 Testing Library의 것(`getByRole` 등)이고, 문서는 `data-testid`보다 role 기준 query를 먼저 쓰라고 적는다. `userEvent` 호출은 Interactions 패널에 보이도록 `await`한다.
- `step`으로 상호작용을 묶으면 패널에 접을 수 있는 그룹으로 보인다.
- component meta나 `.storybook/preview`에 `beforeEach`를 둘 수 있고 cleanup 함수를 돌려줄 수 있다. `fn()` mock은 스토리마다 Storybook이 복원한다. `afterEach`로 상태를 되돌리지 말라고 적혀 있다(스토리의 마지막 상태가 가려진다).
- Vitest addon으로 돌리면 `play` 함수가 테스트 본문이 되어 그 안의 assertion이 검증된다. Storybook UI, 에디터, CLI, CI에서 돌릴 수 있다.

문서의 예시(요약):

```ts
export const FilledForm: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'email@provider.com');
    await userEvent.click(canvas.getByRole('button', { name: 'Log in' }));
    await expect(args.onSubmit).toHaveBeenCalled();
  },
};
```

### GitHub Actions에서 돌리기

[Testing in CI 문서](https://storybook.js.org/docs/writing-tests/in-ci), [원본 mdx](https://github.com/storybookjs/storybook/blob/v10.6.10/docs/writing-tests/in-ci.mdx):

- 스크립트는 `"test-storybook": "vitest --project=storybook"`이다. [Vitest CLI 문서](https://vitest.dev/guide/cli)(v5.1.2)는 `vitest` 명령이 "Will enter the watch mode in development environment and run mode in CI (or non-interactive terminal) automatically"라고 적는다.
- 문서의 GitHub Actions 예시는 Playwright Docker 이미지를 container로 쓴다.

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    container:
      image: mcr.microsoft.com/playwright:v1.58.2-noble
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22.12.0
      - run: npm ci
      - run: npm run test-storybook
```

- 문서는 "a machine image that has Playwright already installed"를 쓰는 것이 가장 빠르다고 적는다. 이미지 태그는 설치한 `playwright` 버전과 맞춰야 한다(문서 예시의 v1.58.2는 현재 최신 1.65.1보다 오래됐다).
- CI에는 떠 있는 Storybook이 없으므로, 실패 링크를 쓰려면 Storybook을 배포한 뒤 `deployment_status` 이벤트의 `environment_url`을 `SB_URL` 환경 변수로 넘겨 `storybookUrl`에 쓰는 예시가 있다. (같은 문서, 2.1)
- CI에서 "Failed to fetch dynamically imported module"이나 "Cannot connect to the iframe"이 나면 `isolate: false`를 쓰거나 `vitest run --shard=1/3`처럼 나누라고 적혀 있다. (Vitest addon 문서, FAQ)
- [Playwright CI 문서](https://playwright.dev/docs/ci)(예시 버전 v1.64.1)는 GitHub Actions에서 `npx playwright install --with-deps`를 쓰고, container 대안으로 `mcr.microsoft.com/playwright:v1.64.1-noble`(`--user 1001`)을 보여준다. 브라우저 바이너리 캐싱은 "not recommended"라고 적는다. 복원 시간이 내려받는 시간과 비슷하고, Linux OS 의존성은 캐싱할 수 없기 때문이다.
- Vitest 문서([Browser Mode](https://vitest.dev/guide/browser/), v5.1.2)는 `browser.headless`가 CI에서 기본 `true`라고 적는다.
- 이 저장소의 `.github/workflows/ci.yml`은 container 없이 `ubuntu-latest`에서 `pnpm check` 한 번으로 모든 검사를 돌린다. Playwright 브라우저 설치 단계는 아직 없다.

### 시간

- GitHub Actions에서 걸리는 시간을 적은 1차 출처는 찾지 못했다. Vitest addon 문서는 test-runner보다 "should be faster ... for most projects"라고만 적고 "We'll do more benchmarking to quantify this in the future"라고 한다. **(미확인)**
- 로컬 실험(macOS, Apple Silicon, 아래 "로컬 실험")에서 스토리 4개 + jsdom 단위 테스트 1개를 돌린 `vitest run`의 Vitest `Duration`은 첫 실행 2.79s, 다음 실행 1.12s였다(wall clock 4.98s / 1.95s). 이것은 GitHub Actions 시간이 아니다.
- 같은 실험에서 `playwright install chromium`(Playwright 1.65.1)은 "Chrome Headless Shell 159.0.8154.6 (playwright chromium-headless-shell v1255)" 100.8 MiB를 내려받았다. Linux runner에서 `--with-deps`가 OS 패키지를 설치하는 시간은 재지 않았다. **(미확인)**

## 2. 같은 실행에서 axe로 위반을 실패 처리하기

### `parameters.a11y.test`

[Accessibility tests 문서](https://storybook.js.org/docs/writing-tests/accessibility-testing)(10.6), [원본 mdx](https://github.com/storybookjs/storybook/blob/v10.6.10/docs/writing-tests/accessibility-testing.mdx):

- a11y addon은 Vitest addon과 같이 돌도록 만들어졌다. 설치는 `npx storybook add @storybook/addon-a11y`.
- `parameters.a11y.test` 값:
  - `'off'`: 자동 검사를 돌리지 않는다. 패널의 수동 검사는 남는다.
  - `'todo'`: 돌리고, 위반은 Storybook UI에서 경고로 보인다. 문서는 CI에서는 "no accessibility errors, warnings, or output"이라고 적는다.
  - `'error'`: 돌리고, 위반이면 UI와 CLI/CI에서 테스트가 실패한다.
- project(`.storybook/preview`), component(meta), story 수준 어디에서나 설정할 수 있다.

소스([`addons/a11y/src/preview.tsx`](https://github.com/storybookjs/storybook/blob/v10.6.10/code/addons/a11y/src/preview.tsx)) 기준 동작:

- a11y addon의 preview annotation 기본값은 `parameters: { a11y: { test: 'todo' } }`다. 그러므로 아무것도 설정하지 않으면 위반이 있어도 CI는 실패하지 않는다.
- 검사는 `afterEach` hook에서 돈다. 즉 `play` 함수가 끝난 뒤의 DOM을 검사한다. `parameters.a11y.disable === true`, `test === 'off'`, `globals.a11y.manual === true` 중 하나면 건너뛴다.
- Vitest를 Storybook 밖에서(CLI) 돌릴 때 위반이 있고 모드가 `failed`(`'error'` 또는 값이 없을 때의 `switch` default)이면 `vitest-axe/matchers`의 `toHaveNoViolations`로 `expect`를 실패시킨다.
- `npx storybook add @storybook/addon-vitest`는 a11y addon이 이미 있으면 automigration `addon-a11y-addon-test`를 돌려 `.storybook/preview`에 `a11y.test: "todo"`와 다음 주석을 넣는다: `'todo' - show a11y violations in the test UI only`, `'error' - fail CI on a11y violations`, `'off' - skip a11y checks entirely`. [`addon-a11y-addon-test.ts`](https://github.com/storybookjs/storybook/blob/v10.6.10/code/lib/cli-storybook/src/automigrate/fixes/addon-a11y-addon-test.ts)

### 규칙을 스토리 단위로 끄기

같은 문서와 [`params.ts`](https://github.com/storybookjs/storybook/blob/v10.6.10/code/addons/a11y/src/params.ts):

- `parameters.a11y`의 필드: `context`(axe `run`의 context, 기본 `'body'`, Node는 못 넘긴다), `config`(`axe.configure()`에 넘긴다), `options`(`axe.run`에 넘긴다), `disable`, `test`.
- 특정 규칙 끄기는 `config.rules`로 한다.

```ts
parameters: {
  a11y: {
    config: {
      rules: [{ id: 'image-alt', enabled: false }],
    },
  },
},
```

- 규칙에 `selector`를 주어 일부 요소만 검사할 수 있다(문서 예: `{ id: 'autocomplete-valid', selector: '*:not([autocomplete="nope"])' }`).
- `context: { include: ['body'], exclude: ['.no-a11y-check'] }`처럼 요소를 제외할 수 있다.
- `options.runOnly`로 ruleset(예: `'wcag2aaa'`)을 바꿀 수 있고, 이때 기본 ruleset을 다시 적어야 한다고 문서가 적는다.
- Storybook은 기본으로 `region` 규칙을 끈다. (문서, [`a11yRunner.ts`](https://github.com/storybookjs/storybook/blob/v10.6.10/code/addons/a11y/src/a11yRunner.ts) `DISABLED_RULES`) 소스에는 `axe.run({ runOnly })`가 tag로 규칙을 다시 켤 수 있어 설정에서 끈 규칙을 run 옵션에도 반영한다는 주석이 있다.
- `globals: { a11y: { manual: true } }`(story, meta, project의 `initialGlobals`)는 자동 검사를 멈추고 Vitest addon으로 돌릴 때도 건너뛴다.

## 3. React 18과 19를 모두 테스트하기

### Storybook이 React 18에서 도는가

- `@storybook/react-vite`, `@storybook/react`, `@storybook/react-dom-shim` 10.6.10의 peer는 모두 `react`/`react-dom` `^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0`이다. (npm registry)
- `@storybook/react-dom-shim`의 preset은 해석된 `react-dom`의 `package.json` 버전이 `18`, `19`, `0.0.0`으로 시작하면 기본 export(`react-18`, `react-dom/client`의 root API)를 쓰고, 아니면 `@storybook/react-dom-shim/react-16`으로 alias한다. [`react-dom-shim/src/preset.ts`](https://github.com/storybookjs/storybook/blob/v10.6.10/code/lib/react-dom-shim/src/preset.ts). 즉 React 18과 19는 같은 경로를 쓴다.
- Vitest addon 문서 FAQ는 "`m.createRoot is not a function`" 오류가 "a React version other than 18"에서 날 수 있다고 하고, alias `'@storybook/react-dom-shim': '@storybook/react-dom-shim/dist/react-16'`를 예시로 든다. 그런데 10.6.10의 `package.json` `exports`에는 `.`과 `./react-16`만 있고 `./dist/react-16`은 없다. 로컬에서 Node `import.meta.resolve`로 해 보면 `@storybook/react-dom-shim/react-16`은 `dist/react-16.js`로 풀리고 `@storybook/react-dom-shim/dist/react-16`은 `ERR_PACKAGE_PATH_NOT_EXPORTED`다. Vite alias로 넣었을 때 어떻게 되는지는 실행해 보지 않았다. **(Vite에서 미확인)**
- 로컬 실험에서 React 18.3.1과 19.3.1 모두 같은 스토리, `play` 함수, a11y 검사가 같은 결과로 돌았다(아래).

### `@testing-library/react` 버전 제약

- 16.0.0(2024-06-03)부터 `@testing-library/dom`이 peer라 따로 설치해야 한다. [v16.0.0 release](https://github.com/testing-library/react-testing-library/releases/tag/v16.0.0), [README @ v16.3.3](https://github.com/testing-library/react-testing-library/blob/v16.3.3/README.md)
- README: "React Testing Library versions 13+ require React v18. If your project uses an older version of React, be sure to install version 12".
- react peer 범위(npm registry): 15.x와 16.0.x는 `^18.0.0`, 16.1.0부터 `^18.0.0 || ^19.0.0`. 그러므로 16.1.0 이상 한 버전으로 React 18과 19를 모두 덮는다. React 17은 12.x가 필요하다.
- `vitest-browser-react` 2.3.0의 peer도 `react` `^18.0.0 || ^19.0.0`이다.

### pnpm에서 React 버전을 바꾸는 방법

- pnpm `overrides`는 root에서만 설정할 수 있고, 문서 예시는 `pnpm-workspace.yaml`에 둔다. override는 `peerDependencies`에도 적용되고 `:peer`로 peer만 겨냥할 수 있다(예: `"react-dom>react:peer": "^18.0.0 || ^19.0.0"`). [pnpm dependency resolution 설정](https://pnpm.io/settings/dependency-resolution). 이 문서 페이지는 `package.json`의 `pnpm.overrides`나 `resolutions`를 언급하지 않는다.
- 로컬 실험(pnpm 12.16.1)에서 `pnpm-workspace.yaml`에 `overrides: { react: 18.3.1, react-dom: 18.3.1, "@types/react": ^18.3.0, "@types/react-dom": ^18.3.0 }`를 넣고 `pnpm install`하자, `package.json`에 직접 적은 `react: 19.3.1`도 18.3.1로 바뀌었다.

### 공개 사례

**Base UI (`mui/base-ui`, 커밋 [`fe537d4`](https://github.com/mui/base-ui/tree/fe537d4c919bf0fcb3bf2ed8b653034ce047d140))**

- `packages/react/package.json`의 peer는 `react`/`react-dom` `^17 || ^18 || ^19`, devDependency는 `react` 19.3.1, `@testing-library/react` 16.3.3. [`packages/react/package.json`](https://github.com/mui/base-ui/blob/fe537d4c919bf0fcb3bf2ed8b653034ce047d140/packages/react/package.json)
- CircleCI에 `react-18` workflow가 있고 `JSDOM tests (React 18)`, `Browser tests (React 18)`, `Typechecking (React 18)`을 `react-version: '^18'`로 돌린다. react-router 8이 React ≥ 19.2.7을 요구해서 `package-overrides: react-router@7`도 같이 준다. [`.circleci/config.yml`](https://github.com/mui/base-ui/blob/fe537d4c919bf0fcb3bf2ed8b653034ce047d140/.circleci/config.yml)
- `react-version`은 MUI 공용 orb의 `install-deps`가 받는다. `pnpm install` 뒤 `pnpm code-infra set-version-overrides --pkg react@^18 ...`을 실행한다. [orb `code-infra.yml` @ 5499485](https://github.com/mui/mui-public/blob/54994858a4669d5d5a3553f29573524a882eb421/.circleci/orbs/code-infra.yml)
- `set-version-overrides`는 `react`가 오면 `react`, `react-dom`, `react-is`, `scheduler`(`react-dom`의 dependency에서 찾는다)를 같이 override하고, React 17이면 `@testing-library/react`를 `^12.1.0`으로 바꾼다. 결과를 `pnpm-workspace.yaml`의 `overrides`에 쓰고 `pnpm dedupe`를 돌린다. `package.json`에 `resolutions`가 있으면 "pnpm 11 ignores it silently"라며 오류를 낸다. [`cmdSetVersionOverrides.mjs`](https://github.com/mui/mui-public/blob/5dacf6db070f5fa8a5cf05f27e0153767c26741a/packages/code-infra/src/cli/cmdSetVersionOverrides.mjs), [`utils/pnpm.mjs` `writeOverridesToWorkspace`](https://github.com/mui/mui-public/blob/5dacf6db070f5fa8a5cf05f27e0153767c26741a/packages/code-infra/src/utils/pnpm.mjs)
- 즉 lockfile은 React 19로 두고, CI job 안에서만 override를 써서 다시 해석한다.

**React Spectrum (`adobe/react-spectrum`, 커밋 [`4143745`](https://github.com/adobe/react-spectrum/tree/41437456ac83aa4ede752cc1496057da79a765c5))**

- yarn과 Jest를 쓰는 저장소다. root `package.json`에 `install-16`, `install-17`, `install-18` 스크립트가 있다. 예: `"install-18": "node scripts/react-18-install-prep.mjs && yarn add react@^18 react-dom@^18 react-test-renderer@^18.3.1 && node scripts/oldReactSupport.mjs"`. 16/17은 `@testing-library/react@^12`, `@testing-library/dom@^8`도 같이 설치한다. [`package.json`](https://github.com/adobe/react-spectrum/blob/41437456ac83aa4ede752cc1496057da79a765c5/package.json)
- 이 스크립트를 CI에서 어떻게 부르는지는 확인하지 않았다. **(미확인)**

**별도 workspace 방식**: React 18을 고정한 별도 workspace 패키지로 같은 소스를 테스트하는 공개 사례는 이번 조사에서 찾지 못했다. **(미확인)**

## 4. 스토리 밖의 단위 테스트를 같이 두기

- Vitest 문서([Browser Mode](https://vitest.dev/guide/browser/), v5.1.2)는 Node 기반 테스트와 브라우저 테스트를 `test.projects`로 나누는 예시를 보여준다. 하나는 `environment: 'node'`, 다른 하나는 `browser: { enabled: true, provider: playwright(), instances: [{ browser: 'chromium' }] }`이고 `include` glob으로 파일을 나눈다. `vitest --project <name>`으로 하나만 돌리고, `--project`는 반복할 수 있고 `!`로 제외할 수 있다. [Projects](https://vitest.dev/guide/projects)
- Vitest 5.0부터 inline project의 `extends`가 기본으로 켜져 root 옵션을 상속한다. `name`, `projects`, `globalSetup`은 상속되지 않는다. ([Projects](https://vitest.dev/guide/projects))
- 브라우저 모드에서 React를 렌더할 때 Vitest 문서는 `vitest-browser-react`의 `render`와 `expect.element`를 예시로 든다. 같은 페이지는 `@testing-library/react`를 브라우저 모드에서 쓸 수 있는지 직접 말하지 않는다.
- Storybook Vitest addon 문서는 jsdom/happy-dom보다 실제 브라우저 쪽이 "more accurate"하다고 적고, 기존 Vitest 테스트와는 별도 project로 나누라고 적는다.
- Base UI는 같은 `@testing-library/react` 테스트를 환경 변수 `VITEST_ENV`로 jsdom과 브라우저에서 모두 돌린다. `test:jsdom`은 `VITEST_ENV=jsdom`, `test:chromium`은 `VITEST_ENV=chromium`이고 기본 `test`는 `test:chromium`이다. 공용 config는 `environment: 'jsdom'`을 두고, `VITEST_ENV`가 `chromium`/`firefox`/`webkit`/`all-browsers`면 `browser`(Playwright, headless, `timezoneId: 'UTC'`)를 켠다. CI에는 `JSDOM tests`와 `Browser tests` job이 따로 있다. [`package.json`](https://github.com/mui/base-ui/blob/fe537d4c919bf0fcb3bf2ed8b653034ce047d140/package.json), [`vitest.shared.mts`](https://github.com/mui/base-ui/blob/fe537d4c919bf0fcb3bf2ed8b653034ce047d140/vitest.shared.mts). 이 사례는 `@testing-library/react` 16.3.3이 Vitest 5.1.2 브라우저 모드에서 쓰이고 있다는 증거다.
- 로컬 실험에서 `unit`(jsdom + `@testing-library/react` + `user-event`)과 `storybook`(브라우저 모드) project를 한 `vitest.config.ts`에 두고 `vitest run` 한 번으로 같이 돌렸다.

## 로컬 실험

`/tmp`의 일회용 프로젝트에서 돌렸고 저장소에는 넣지 않았다. 환경: macOS(Darwin 24.6.0), Node 26, pnpm 12.16.1.

설치한 버전: `storybook`, `@storybook/react-vite`, `@storybook/addon-vitest`, `@storybook/addon-a11y` 10.6.10, `vitest`/`@vitest/browser`/`@vitest/browser-playwright` 5.1.2, `playwright` 1.65.1, `vite` 8.4.0, `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2, `@testing-library/user-event` 14.6.13, `jsdom` 31.0.1.

구성:

- `.storybook/main.ts`의 `addons`에 a11y와 vitest를 등록하고, `.storybook/preview.ts`에 `parameters: { a11y: { test: "error" } }`만 뒀다. `vitest.setup.ts`는 두지 않았다.
- `vitest.config.ts`에 `unit`(jsdom)과 `storybook`(`storybookTest` + Playwright chromium headless) project.
- 스토리: `Default`(`play`에서 클릭 후 `fn()` 호출과 텍스트를 검사), `NoName`(이름 없는 버튼), `NoNameRuleOff`(`config.rules`로 `button-name` 끔), `NoNameTodo`(`a11y.test: 'todo'`).

결과(React 19.3.1과, `pnpm-workspace.yaml` `overrides`로 바꾼 React 18.3.1에서 같았다):

```
UNIT_REACT_VERSION 18.3.1
 ✓ |unit| src/Button.test.tsx > jsdom + RTL 39ms
REACT_VERSION 18.3.1
 ✓ |storybook (chromium)| src/Button.stories.tsx > Default 249ms
 × |storybook (chromium)| src/Button.stories.tsx > No Name 52ms
 ✓ |storybook (chromium)| src/Button.stories.tsx > No Name Rule Off 11ms
 ✓ |storybook (chromium)| src/Button.stories.tsx > No Name Todo 9ms
```

`NoName`의 실패 메시지는 `expect(received).toHaveNoViolations(expected)`, `"Buttons must have discernible text (button-name)"`이고 axe 4.14 규칙 링크와 Storybook 스토리 링크(`http://localhost:6006/?path=/story/button--no-name...`)가 붙었다.

## 열린 질문

- GitHub Actions(`ubuntu-latest`)에서 Playwright 설치(`--with-deps` 또는 container)와 스토리 테스트에 걸리는 실제 시간.
- 문서의 `@storybook/react-dom-shim/dist/react-16` alias가 Vite에서 풀리는지. React 18/19에서는 이 alias가 필요 없다.
