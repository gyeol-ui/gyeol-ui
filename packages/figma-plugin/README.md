# @gyeol-ui/figma-plugin

gyeol-ui Figma 라이브러리의 Variables, Text Style, Effect Style과 Icon을 저장소의 원본(`packages/tokens/tokens/`, `packages/icons/svg/`)과 같은 형식으로 내보내고 동기화 PR을 여는 Figma 개발 플러그인입니다. Community에 배포하지 않고 Figma 데스크톱 앱에서 개발 플러그인으로만 씁니다.

플러그인 하나에 명령이 두 개 있고, 명령마다 다른 화면을 띄웁니다. PAT는 두 명령이 함께 쓰고, `main`의 파일을 읽어 비교할 때와 동기화할 때 모두 씁니다. PAT를 저장하기 전에는 검증 결과까지만 보입니다.

### 토큰 내보내기

1. Variables를 Figma 기본 export와 똑같은 파일 세 개(`Primitive/default`, `Semantic/light`, `Semantic/dark`)로 바꾸고, 로컬 Text Style과 Effect Style을 DTCG `typography`, `shadow` 토큰으로 `Style/default`에 쓴다. Style의 필드가 변수에 바인딩되지 않았거나, `fontStyle`이 바인딩됐거나, 문단 간격·들여쓰기가 0이 아니거나, drop shadow가 아닌 효과가 있으면 Style 이름과 필드 이름을 보여 주고 멈춘다.
2. `@gyeol-ui/figma-export`의 규칙으로 검증한다. 위반이 있으면 collection/mode, 토큰 경로, 이유를 보여 준다.
3. 검증을 통과하면 `main`의 토큰 파일을 `api.github.com`에서 PAT로 읽어 토큰 단위로 비교하고, 추가, 삭제, 값 변경(전과 후)을 보여 준다. Style은 필드마다 가리키는 변수를 보여 준다. `main`에 Style 파일이 아직 없으면 Style 토큰은 모두 추가로 보인다.
4. 변경이 없거나, 검증에 실패했거나, PAT가 없거나, `main`을 읽지 못했으면 동기화 버튼을 막고 이유를 보여 준다.
5. PR 제목을 확인하고 동기화하면, 저장한 PAT로 `figma-sync` workflow를 실행시키고 실행 링크를 보여 준다. workflow가 다시 검증하고 토큰 파일 PR을 열거나 갱신한다([ADR-0007](../../docs/adr/0007-plugin-dispatches-sync-workflow.md)).

### 아이콘 내보내기

1. `Icons` 페이지 안의 컴포넌트를 모두 `exportAsync({ format: "SVG_STRING" })`(기본 옵션)로 내보낸다. 파일 이름은 `<컴포넌트 이름>.svg`다. 다른 페이지의 컴포넌트와 컴포넌트가 아닌 노드(출처 텍스트 등)는 무시한다.
2. `@gyeol-ui/figma-export`의 아이콘 규칙으로 검증한다. 이름이 같은 컴포넌트가 여럿인 것도 위반이다. 위반이 있으면 Icon 이름, 이유, 규칙을 보여 준다.
3. 검증을 통과하면 `main`의 `packages/icons/svg/`를 PAT로 읽어 Icon 단위로 비교하고, 추가, 삭제, 변경된 Icon을 그림으로 보여 준다. 변경은 바뀌기 전과 후의 그림을 나란히 그린다.
4. 변경이 없거나, 검증에 실패했거나, `Icons` 페이지에 컴포넌트가 없거나, PAT가 없거나, `main`을 읽지 못했으면 동기화 버튼을 막고 이유를 보여 준다.
5. PR 제목(기본값 `feat(icons): Figma 아이콘을 동기화한다`)을 확인하고 동기화하면, 저장한 PAT로 `figma-sync-icons` workflow를 실행시키고 실행 링크를 보여 준다. 삭제된 Icon이 있으면 `!`를 붙이라고 안내한다.

`main`은 PAT로 읽으므로 GitHub API 요청 한도는 PAT마다 시간당 5,000번입니다. 토큰은 한 번 읽을 때 세 번, 아이콘은 폴더 목록 한 번과 Icon마다 한 번을 씁니다. 한도를 넘으면 풀릴 때까지 남은 시간을 보여 줍니다. 인증 없이 읽으면 한도가 IP마다 시간당 60번이라 Icon이 늘면 "다시 읽기"를 거의 할 수 없어서 PAT로 읽습니다.

## PAT 만들고 넣기

미리보기와 동기화에는 `gyeol-ui/gyeol-ui`의 Actions 쓰기 권한만 가진 fine-grained PAT가 필요합니다. 이 PAT로는 workflow를 실행시키는 것만 할 수 있고, 코드를 쓰거나 PR을 merge할 수 없습니다(ADR-0007). 이 저장소는 공개 저장소라 권한을 더하지 않아도 같은 PAT로 `main`의 파일을 읽을 수 있습니다. 비공개 저장소에서 쓴다면 Contents "Read-only"를 더해야 하고, 없으면 플러그인이 403 안내를 보여 줍니다.

1. GitHub의 Settings → Developer settings → Personal access tokens → Fine-grained tokens에서 "Generate new token"을 누릅니다.
2. Resource owner는 `gyeol-ui`, Expiration은 30일, Repository access는 "Only select repositories"로 `gyeol-ui/gyeol-ui` 하나를 고릅니다.
3. Repository permissions에서 Actions만 "Read and write"로 바꿉니다(Metadata 읽기는 자동으로 붙습니다). 다른 권한은 주지 않습니다.
4. 만든 PAT(`github_pat_…`)를 복사해 플러그인 아래쪽 "GitHub PAT" 칸에 붙여 넣고 "확인하고 저장"을 누릅니다.

플러그인은 PAT로 `figma-sync` workflow를 읽어 확인한 뒤에만 저장합니다. 틀렸거나 만료된 PAT(401)는 저장하지 않고 다시 입력하라고 안내합니다. 저장소 접근이 빠진 PAT는 GitHub가 404로 답하므로, 그때는 2번의 저장소 선택과 3번의 권한을 확인합니다. 확인은 workflow를 읽기만 하므로 Actions 권한을 "Read-only"로 준 PAT도 저장됩니다. 그런 PAT로 동기화하면 GitHub가 거절하고 플러그인이 그 이유를 보여 줍니다.

PAT는 Figma의 `figma.clientStorage`에 저장되어 이 기기의 이 플러그인에서만 읽힙니다. 두 명령이 같은 플러그인이라 한 명령에서 저장한 PAT를 다른 명령에서도 씁니다. 같은 PAT로 `figma-sync`와 `figma-sync-icons`를 모두 실행할 수 있으므로 확인은 `figma-sync` 하나로 합니다. 기기를 다른 사람과 같이 쓰거나 PAT를 바꿀 때는 "PAT 지우기"를 누릅니다. PAT가 만료되면 동기화할 때 401 안내가 나오므로, 지우고 새로 만든 PAT를 넣습니다.

## 빌드

저장소 루트에서 실행합니다. `@gyeol-ui/figma-export`가 먼저 빌드됩니다.

```sh
pnpm install
pnpm turbo run build --filter @gyeol-ui/figma-plugin
```

`dist/main.js`(Figma 샌드박스에서 도는 코드)와 `dist/ui.html`(플러그인 창, JS와 CSS를 담은 HTML 파일 하나)이 생깁니다.

## Figma 데스크톱에 불러오기

플러그인 개발과 실행은 Figma 데스크톱 앱에서만 할 수 있습니다.

1. Figma 데스크톱 앱에서 [gyeol-ui 라이브러리 파일](https://www.figma.com/design/dXV2PHLnvNOd0h2pJwh2Db/gyeol-ui)을 엽니다.
2. 메뉴에서 Plugins → Development → Import plugin from manifest…를 고르고 이 폴더의 `manifest.json`을 선택합니다. 한 번만 하면 됩니다.
3. Plugins → Development → gyeol-ui export → "토큰 내보내기" 또는 "아이콘 내보내기"로 실행합니다. 예전에 `gyeol-ui token export`라는 이름으로 불러왔어도 플러그인 ID가 같아 다시 불러오지 않아도 됩니다.

코드를 고친 뒤에는 다시 빌드하고 플러그인을 다시 실행합니다. 창의 "다시 읽기"는 Variables와 Style, 또는 `Icons` 페이지만 다시 읽습니다.

## 개발

| 명령             | 하는 일                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| `pnpm build`     | main과 UI를 Vite 설정 두 개(`vite.main.config.ts`, `vite.ui.config.ts`)로 빌드한다                     |
| `pnpm test`      | 변환기 테스트(Plugin API 스냅샷 → 기본 export)와 미리보기, PR 제목, GitHub 응답 helper 테스트를 돌린다 |
| `pnpm typecheck` | `tsc --noEmit`                                                                                         |

변환기 테스트의 입력은 `packages/figma-export/fixtures/`의 Plugin API 스냅샷(Variables와 Style)이고, 기대값은 같은 폴더의 토큰 파일 네 개(같은 순간의 Variables 기본 export와 손으로 쓴 Style 파일)입니다. 아이콘 테스트는 같은 폴더의 `icons/`(Figma `Icons` 페이지에서 뜬 SVG)를 내보낸 Icon 목록으로 읽습니다. Figma가 export 형식을 바꾸면 fixture를 다시 떠서 변환기와 tokens 빌드를 함께 고칩니다([ADR-0006](../../docs/adr/0006-figma-native-dtcg-as-token-source.md)).
