# Figma 내보내기 플러그인은 PR을 직접 만들지 않고 workflow를 실행시킨다

Figma 내보내기 플러그인(토큰 내보내기와 아이콘 내보내기 명령)은 GitHub에 직접 커밋하거나 PR을 만들지 않는다. 처음에는 토큰 내보내기(Figma ①)에 대해 정했고, 아이콘 파이프라인(Phase 0 스펙 8)에서 같은 원칙을 아이콘으로 넓혔다. Actions 쓰기 권한 하나만 가진 fine-grained PAT로 동기화 workflow(`figma-sync`, `figma-sync-icons`)를 `workflow_dispatch`로 실행시키고, 압축한 파일과 PR 제목을 input으로 넘긴다. 입력 검증, 커밋, PR 열기와 갱신은 workflow가 `gyeol-ui-bot` App 토큰으로 한다. PAT는 `figma.clientStorage`에 암호화 없이 저장되는데, PR을 직접 만들려면 Contents 쓰기 권한이 필요하고 이 권한이 있으면 API로 PR을 merge할 수도 있다. 저장소 ruleset은 필요한 승인 수가 0개라(혼자 관리하는 저장소), PAT가 새면 merge를 거쳐 npm 배포까지 이어질 수 있다. Actions 쓰기 권한만 있으면 공격자가 할 수 있는 일은 이 workflow들로 토큰 파일이나 아이콘 SVG PR을 여는 것뿐이고, 그 PR은 사람이 리뷰해야 merge된다.

## 검토한 대안

- **Contents와 Pull requests 쓰기 권한의 PAT로 플러그인이 직접 PR을 만들기**: 구조가 가장 단순하다. 하지만 새어 나간 토큰으로 merge와 배포까지 할 수 있다.
- **GitHub App과 OAuth, 토큰 교환 proxy(예: Cloudflare Worker)**: 수명이 짧은 사용자 토큰을 쓸 수 있다. 하지만 GitHub의 device flow 엔드포인트가 CORS를 허용하지 않아 서버를 따로 운영해야 한다.
- **PAT를 저장하지 않고 실행할 때마다 붙여 넣기**: 저장 위험은 없지만 번거롭다. 권한을 Actions 쓰기 하나로 줄이면 저장해도 위험이 작다.

## 결과

- 플러그인이 받는 입력 가운데 사람이 쓰는 글자는 PR 제목 하나뿐이다. PR 본문(토큰이나 아이콘 변경 목록)은 workflow가 직접 계산한다.
- workflow는 `main` ref에서만 돈다. workflow 하나가 쓰는 경로는 하나다. `figma-sync`는 `packages/tokens/tokens/`, `figma-sync-icons`는 `packages/icons/svg/` 아래 파일만 쓴다. 검증에 실패하면 PR을 만들지 않는다.
- 두 명령은 플러그인 하나(같은 플러그인 ID)에 둔다. `figma.clientStorage`가 플러그인 ID별로 나뉘므로 PAT를 한 번만 입력하면 된다.
- `workflow_dispatch` input의 전체 크기에는 제한이 있다. 토큰과 아이콘이 늘어날 것에 대비해 플러그인은 파일을 gzip으로 압축하고 base64로 바꿔 보낸다.
- 동기화 결과는 플러그인 안에서 바로 보이지 않는다. 플러그인은 workflow 실행 링크를 보여 준다.
