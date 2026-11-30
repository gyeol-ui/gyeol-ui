# @gyeol-ui/figma-plugin

gyeol-ui Figma 라이브러리의 Variables를 토큰 원본(`packages/tokens/tokens/`)과 같은 형식으로 내보내는 Figma 개발 플러그인입니다. Community에 배포하지 않고 Figma 데스크톱 앱에서 개발 플러그인으로만 씁니다.

지금은 다음을 합니다. 동기화 버튼의 동작(PAT, workflow 실행)은 아직 없습니다.

1. Variables를 Figma 기본 export와 똑같은 파일 세 개(`Primitive/default`, `Semantic/light`, `Semantic/dark`)로 바꾼다.
2. `@gyeol-ui/tokens/figma`의 규칙으로 검증한다. 위반이 있으면 collection/mode, 토큰 경로, 이유를 보여 준다.
3. 검증을 통과하면 `main`의 토큰 파일을 `api.github.com`에서 인증 없이 읽어 토큰 단위로 비교하고, 추가, 삭제, 값 변경(전과 후)을 보여 준다.
4. 변경이 없거나, 검증에 실패했거나, `main`을 읽지 못했으면 동기화 버튼을 막고 이유를 보여 준다.

인증 없는 GitHub API 요청은 IP마다 시간당 60번까지입니다. 한 번 읽을 때 세 번을 쓰므로 "다시 읽기"는 한 시간에 20번까지 됩니다. 한도를 넘으면 풀릴 때까지 남은 시간을 보여 줍니다.

## 빌드

저장소 루트에서 실행합니다. `@gyeol-ui/tokens`가 먼저 빌드됩니다.

```sh
pnpm install
pnpm turbo run build --filter @gyeol-ui/figma-plugin
```

`dist/main.js`(Figma 샌드박스에서 도는 코드)와 `dist/ui.html`(플러그인 창, JS와 CSS를 담은 HTML 파일 하나)이 생깁니다.

## Figma 데스크톱에 불러오기

플러그인 개발과 실행은 Figma 데스크톱 앱에서만 할 수 있습니다.

1. Figma 데스크톱 앱에서 gyeol-ui 라이브러리 파일을 엽니다.
2. 메뉴에서 Plugins → Development → Import plugin from manifest…를 고르고 이 폴더의 `manifest.json`을 선택합니다. 한 번만 하면 됩니다.
3. Plugins → Development → gyeol-ui token export로 실행합니다.

코드를 고친 뒤에는 다시 빌드하고 플러그인을 다시 실행합니다. 창의 "다시 읽기"는 Variables만 다시 읽습니다.

## 개발

| 명령 | 하는 일 |
|---|---|
| `pnpm build` | main과 UI를 Vite 설정 두 개(`vite.main.config.ts`, `vite.ui.config.ts`)로 빌드한다 |
| `pnpm test` | 변환기 테스트(Plugin API 스냅샷 → 기본 export)와 미리보기 helper 테스트를 돌린다 |
| `pnpm typecheck` | `tsc --noEmit` |

변환기 테스트의 입력과 기대값은 `packages/tokens/fixtures/figma-export/`의 스냅샷과 기본 export입니다. Figma가 export 형식을 바꾸면 fixture를 다시 떠서 변환기와 tokens 빌드를 함께 고칩니다([ADR-0006](../../docs/adr/0006-figma-native-dtcg-as-token-source.md)).
