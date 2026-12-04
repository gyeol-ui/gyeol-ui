# 워크플로우

[로드맵](./roadmap.md)의 항목을 구현하는 반복 절차와, 학습 노트를 쓰는 방법이다.

## 역할

- **에이전트**: 조사하고, 코드를 쓰고, 학습 노트를 쓴다.
- **사람**: 설계를 결정하고, 코드를 적극적으로 리뷰하고, 필요할 때 학습 노트를 요청한다.

## 단위

작업은 Phase → 스펙 → 티켓 → PR 순서로 나뉜다.

- **스펙**: 한 번의 설계 인터뷰로 결정을 끝낼 수 있는 작업 묶음이다(예: "토큰 파이프라인", "Button"). 로드맵의 항목 하나이고, spec 이슈 하나와 짝을 이룬다.
- **티켓**: 스펙을 나눈 조각이고, spec 이슈의 sub-issue다. 목적 하나를 이루고, 사람이 리뷰하기 적절한 크기이며, 따로 검증할 수 있는 조각이다. 티켓 하나가 PR 하나다. 사람이 PR마다 한 가지 목적만 놓고 꼼꼼히 리뷰할 수 있게 하려는 것이다.

`/to-tickets` 스킬은 티켓을 "vertical slice"라고 부른다. 이 저장소에서는 혼동을 피하려고 "슬라이스"라는 말을 쓰지 않는다.

Phase를 시작할 때는 Phase 전체에 걸친 규칙(예: 컴포넌트 폴더 구조)을 정하는 `/grill-with-docs`를 한 번 먼저 한다. 범위가 한 세션에 담기지 않으면 `/wayfinder`를 쓴다.

## 결정을 적는 곳

| 결정 | 적는 곳 |
|---|---|
| Phase 전체에 걸친 규칙 | [`docs/architecture.md`](./architecture.md) |
| 코드를 쓰고 리뷰할 때의 규칙(함수 인자 모양 등) | [`docs/coding-standards.md`](./coding-standards.md) |
| 스펙 하나 안에서 끝나는 결정 | spec 이슈의 Implementation Decisions |
| 되돌리기 어렵고, 맥락 없이는 의아하고, 실제 trade-off가 있었던 결정의 이유 | [`docs/adr/`](./adr/) |
| 용어 | [`GLOSSARY.md`](../GLOSSARY.md) |

## PR 나누기

- PR은 두 조건을 모두 만족하게 나눈다.
  - **목적 하나**: PR의 목적을 한 문장으로 쓸 수 있고 모든 변경이 그 목적을 위한 것이다. 그 한 문장이 PR 제목의 설명이 된다.
  - **사람이 리뷰하기 적절한 크기**: 사람이 한 번 앉아서 모든 변경을 읽고 이해할 수 있다.
- 예: oxlint, Prettier, pre-commit hook 설정은 "커밋 전에 코드 품질을 검사한다"는 목적 하나이고 한 번에 읽을 수 있어 PR 하나다.
- 예: 토큰 변환기와 Storybook 설정은 목적이 달라 PR을 나눈다.
- 예: 토큰 변환기 하나가 한 번에 읽기 어려울 만큼 크면, 목적을 더 작은 단계(예: 입력 읽기, CSS 변수 출력)로 나눠 PR을 나눈다.
- 크기에는 숫자 기준을 두지 않는다. 구현 중에 diff가 커지면 목적이 정말 하나인지, 한 번에 리뷰할 수 있는지 다시 보고, 나눌 수 있으면 사람에게 제안한다.
- 같은 문서를 고치는 PR이 있으면, 그 문서의 작은 정정은 함께 넣어도 된다.
- `docs/learning/`(학습 노트와 노트 모듈)의 변경은 목적 하나 규칙의 예외다. 티켓을 진행하는 중에 노트를 요청받으면 별도 브랜치나 PR을 만들지 않고, 그 티켓 브랜치에 커밋해 같은 PR로 낸다. 노트가 다루는 코드와 함께 merge되게 하려는 것이다.
- 티켓 하나가 PR 하나다. 저장소 밖의 일만 하는 티켓 두 가지만 예외로, PR 없이 무엇을 했는지 댓글로 남기고 닫는다. 사람 작업 티켓(`ready-for-human`, 예: 저장소 설정 변경)과 Figma 티켓("Figma 티켓")이다.
- 코드를 바꾸는 PR에는 반드시 티켓이 있다. 문서만 바꾸는 PR은 티켓 없이 열 수 있다.

## 스펙 반복

| 순서 | 하는 일 | 명령 | 결과물 |
|---|---|---|---|
| 1 | 로드맵에서 다음 스펙을 고른다 | 없음 | 스펙 범위 |
| 2 | 설계를 인터뷰로 정한다 | `/grill-with-docs` | `GLOSSARY.md`, `docs/adr/` 갱신 |
| 3 | 스펙을 이슈로 정리하고 티켓으로 나눈다 | `/to-spec`, `/to-tickets` | spec 이슈, 티켓(sub-issue) |
| 4 | 티켓을 구현한다 | `/implement <티켓>` | 티켓 브랜치의 커밋, PR |
| 5 | 사람이 리뷰한다 | 없음 | 리뷰 반영 커밋 |
| 6 | merge한다 | 없음 | `main` 반영 |
| 7 | 로드맵에 완료를 표시하고 spec 이슈를 닫는다 | 없음 | `docs/roadmap.md` 갱신 |

4~6은 티켓마다 반복한다. 7은 스펙의 마지막 PR에서 한다.

### 2. 설계 인터뷰

- 배경 학습과 사실 조사는 이 단계 안에서 한다. 에이전트는 필요한 사실(라이브러리 현황, 참고할 오픈소스 구현, 명세)을 직접 조사해서 질문과 함께 제시한다.

### 3. spec 이슈와 티켓

- 모든 스펙에서 `/to-spec`으로 spec 이슈를 만든다. 템플릿은 스킬을 따르되, 이 저장소에서는 다음을 지킨다.
  - 본문 첫 줄에 해당 로드맵 항목의 링크를 단다.
  - User Stories는 행위자(사용자 개발자, 디자이너, 기여자)별로 핵심만 짧게 쓴다. 템플릿의 영어 형식(`As a <행위자>, I want <원하는 것>, so that <얻는 것>`)과 같은 세 칸을 "<행위자>로서, <원하는 것>을 원한다. <얻는 것>을 위해서다." 형식의 한국어 문장으로 쓴다(예: "디자이너로서, 배포된 Storybook 링크로 토큰을 보기를 원한다. 저장소 없이 Figma 값과 비교하기 위해서다").
  - 중심은 Implementation Decisions다. 인터뷰에서 정했지만 ADR로 남기지 않는 결정을 빠짐없이 적는다.
- `/to-tickets`로 티켓을 spec 이슈의 sub-issue로 만든다. 티켓 본문에는 그 티켓의 What to build, 수용 기준, blocker만 적는다. 여러 티켓에 공통인 결정은 spec 이슈에만 둔다.

#### Figma 티켓

Figma 컴포넌트가 있는 컴포넌트 스펙(Text/Heading 제외)은 Figma 컴포넌트를 만드는 티켓을 코드 티켓보다 먼저 둔다. Figma가 원본이기 때문이다([ADR-0001](./adr/0001-figma-as-source-of-truth.md)). 만드는 규칙은 [`architecture.md`](./architecture.md)의 "Figma 컴포넌트 만들기"를 따른다.

- 순서는 스펙의 API 결정 → Figma 티켓 → 코드 티켓이다. 코드 티켓은 Figma 티켓에 막힌다.
- 라벨은 `ready-for-agent`다. 에이전트가 `use_figma`로 만들고, PR 없이 닫는다. Figma 변경은 PR diff로 리뷰할 수 없기 때문이다.
- 수용 기준
  - `use_figma`로 읽은 `componentPropertyDefinitions`가 spec 이슈의 props와 글자 그대로 같다.
  - 바인딩되지 않은 값이 0개다.
  - 사람이 Figma에서 확인하고 라이브러리를 publish했다. publish는 Plugin API로 할 수 없어 사람이 한다.
- 닫는 댓글에는 property 목록과 spec 대조, 스크린샷, Figma 노드 링크, variant 행렬에서 뺀 조합과 그 이유를 남긴다.
- 코드 티켓에서 `interaction` 상태의 모양이나 토큰이 바뀌면 같은 티켓에서 Figma도 고친다.

#### Code Connect template을 고치는 코드 티켓

컴포넌트 코드 티켓이 Code Connect template을 더하거나 고치면 다음을 지킨다. 쓰는 규칙은 [`architecture.md`](./architecture.md)의 "Code Connect"를 따른다. PR CI는 Code Connect template을 읽을 수 있는지만 보고 출력이 맞는지는 보지 않기 때문이다.

- 에이전트가 로컬에서 `figma connect preview <파일> --props …`로 대표 조합(기본, 기본이 아닌 variant, 켤 수 있는 VARIANT와 BOOLEAN, `interaction`이 출력에 영향이 없는 것)의 출력을 뽑아 PR 본문에 붙인다. `preview`는 Figma 토큰(`FIGMA_ACCESS_TOKEN`)이 필요하다.
- fork 기여자가 토큰이 없어 `preview`를 돌리지 못하면 관리자가 대신 돌려 PR 댓글로 붙인다.
- merge 뒤 publish되면 사람이 Dev Mode에서 그 컴포넌트 instance를 한 번 선택해 예시를 확인한다. 로컬 `preview`는 component set의 숨겨진 레이어를 켜서 그리지 못하고, 중첩 instance를 publish된 연결로만 잇기 때문이다. 숨겨진 레이어(켜는 Icon 등)는 그 컴포넌트 페이지에서 그 레이어를 켠 예제 instance(`architecture.md` "Figma 컴포넌트 만들기")로 `// url=`만 바꾼 사본을 만들어 `preview`한다. 사본은 커밋하지 않는다.

### 4. 구현

- `main`에서 티켓 브랜치 `ticket/<이슈 번호>-<이름>`(예: `ticket/12-token-build`)을 만들고 그 위에서 작업한다.
- 앞 티켓의 PR이 merge된 뒤에 다음 티켓을 시작한다. 서로 막지 않는 티켓은 동시에 진행해도 된다.
- 기본은 저장소 폴더 하나에서 `git switch`로 브랜치를 바꿔 가며 작업한다. worktree는 세션 여러 개가 동시에 작업할 때만 만든다("worktree" 참고).
- `/implement`는 티켓과 함께 부모 spec 이슈를 읽고 작업한다.
- `/implement`는 내부에서 `tdd`와 `code-review` 스킬을 실행하고 현재 브랜치에 커밋한다. 따로 실행하지 않는다.
- `/implement-spec`은 쓰지 않는다. 모든 티켓을 통합 브랜치 하나에 모아 PR 하나로 내기 때문이다. 티켓마다 `/implement`를 따로 실행한다.
- 티켓을 구현하면 PR을 연다. PR 본문에 `Closes #<이슈 번호>`를 적어 merge할 때 티켓이 닫히게 한다.

#### worktree

worktree는 같은 저장소를 다른 폴더에 한 벌 더 꺼내 둔 것이다. 폴더가 따로 있으니 브랜치 두 개를 동시에 열어 둘 수 있다.

```text
design-system/                                    ← 저장소 폴더: ticket/105 작업 중
design-system/.claude/worktrees/ticket-106-name/  ← worktree: ticket/106 작업 중
```

**언제 만드나**

- 다른 세션이 저장소 폴더를 쓰고 있는데 동시에 작업해야 할 때만 만든다. 같은 폴더에서 브랜치를 바꾸면 그 세션이 작업하던 파일이 바뀌기 때문이다.
- 예: 세션 A가 저장소 폴더에서 `ticket/105`를 하는 동안 세션 B가 `ticket/106`이나 문서 PR을 시작하면, B만 worktree를 만든다.
- 티켓을 하나씩 진행할 때는 만들지 않는다.

**이름**

- 브랜치 이름은 저장소 폴더에서 작업할 때와 같다(`ticket/12-token-build`).
- 폴더는 브랜치 이름의 `/`를 `-`로 바꿔 `.claude/worktrees/ticket-12-token-build`에 둔다.
- Claude Code의 `EnterWorktree`는 브랜치 이름을 `worktree-<이름>`으로 붙인다. 만든 직후 `git branch -m ticket/12-token-build`로 바꾼다.

**worktree 안에서 git 쓰기**

- git 명령은 worktree 폴더에서 실행한다. 저장소 폴더는 다른 세션이 쓰고 있으므로 `cd`나 `git -C`로 그쪽을 가리키지 않는다.
- git 명령은 하나씩 실행한다(예: `git commit`, `git push`, `gh pr create`를 각각). Claude Code의 worktree 세션은 git이 다른 폴더를 건드리지 않는지 실행 전에 검사하는데, `&&`로 길게 이은 명령은 대상 폴더를 확인할 수 없어 통째로 거절한다.

merge한 뒤 지우는 방법은 "6. merge"에 있다.

### 5. 사람 리뷰

- 사람은 PR을 읽고 질문하고 수정을 요청한다. 에이전트의 `code-review`를 통과했다는 것이 사람 리뷰를 대신하지 않는다.
- 리뷰에서 설계가 바뀌면 에이전트는 리뷰 반영 커밋과 함께 spec 이슈의 Implementation Decisions를 고치고, 무엇이 왜 바뀌었는지 PR 링크와 함께 spec 이슈에 댓글로 남긴다. ADR 조건에 해당하면 ADR도 쓴다. 다음 티켓이 예전 결정을 따르지 않게 하려는 것이다.

### 6. merge

- PR은 squash merge만 한다. `main`은 CI 통과를 필수로 보호한다.
- squash 커밋에는 PR 제목만 담고 본문은 비운다(저장소 설정: 제목 `PR_TITLE`, 메시지 `BLANK`). release-please가 커밋 본문까지 읽어 버전과 CHANGELOG를 잘못 만들지 않게 하려는 것이다. PR 본문은 GitHub PR에 남고, 커밋 제목의 `(#번호)`로 찾는다.
- PR 본문에서 `BEGIN_COMMIT_OVERRIDE`라는 단어를 설명으로 쓸 때는 밑줄을 `\_`로 이스케이프한다(코드 span 밖에서 `BEGIN\_COMMIT\_OVERRIDE`). release-please는 이 단어가 본문 어디에 있든 그 뒤의 글을 커밋 메시지 대신 쓴다(`docs/architecture.md` "릴리스").
- 저장소 관리자는 `main` ruleset을 우회할 수 있다. 실수로 남은 설정이 아니라 일부러 둔 예외이므로 지우지 않는다. 관리자도 평소에는 PR로 merge한다.
- merge하면 PR 브랜치를 로컬과 원격 모두에서 지운다.
  - 원격: 저장소 설정 "Automatically delete head branches"가 켜져 있어 GitHub가 지운다.
  - CLI로 merge할 때는 저장소 폴더 안에서 `gh pr merge <번호> --squash --delete-branch`를 실행한다. 로컬 브랜치를 지우고 `main`으로 옮겨 최신으로 맞춘다. `--repo`를 붙이면 `gh`가 로컬 저장소를 건드리지 않아 로컬 브랜치가 남으므로 붙이지 않는다.
  - 웹에서 merge했으면 `git switch main && git pull`로 맞춘 뒤 `git branch -D <브랜치>`로 지운다. squash merge라 `main`의 이력에 브랜치 커밋이 없어서 `-d`는 거절된다.
  - worktree에서 작업한 브랜치는 merge하기 전에 worktree를 지운다. 브랜치가 worktree에 체크아웃되어 있으면 git이 그 로컬 브랜치를 지우지 못하기 때문이다. 순서는 이렇다.
    1. worktree에 커밋하지 않은 변경이 없는지 확인한다.
    2. 저장소 폴더로 나온다. Claude Code에서는 `ExitWorktree`의 `keep`을 쓴다. `remove`는 squash merge로 `main`에 들어가지 않는 브랜치 커밋을 버릴 작업으로 보고 확인을 요구한다.
    3. 저장소 폴더에서 `git worktree remove <worktree 경로>`로 지운다.
    4. 위 CLI 절차대로 `gh pr merge`를 실행한다. 이때 `gh`는 PR 브랜치를 지우기만 하고, 저장소 폴더의 브랜치를 바꾸거나 `main`을 받아 오지 않는다. PR 브랜치에서 `main`으로 옮길 때만 받아 오기 때문이다.
    5. 저장소 폴더가 `main`에 있으면 `git pull`로 최신으로 맞춘다.
  - 원격에서 지워진 브랜치의 추적 ref(`origin/<브랜치>`)는 `git fetch --prune`이 정리한다. `git config fetch.prune true`를 켜 두면 `git pull`할 때마다 정리된다.
- PR 제목은 Conventional Commit 형식으로 쓴다. release-please가 이 제목을 읽는다.
- scope는 패키지나 앱 이름(`tokens`, `tailwind`, `react`, `icons`, `figma-plugin`, `figma-export`, `storybook`)이다. 저장소 전체 변경에는 scope를 쓰지 않는다.
- PR 제목과 커밋 제목의 설명은 한국어로 쓰고, type과 scope는 영어 그대로 둔다(예: `ci: PR 제목 검사를 별도 워크플로로 분리`).

### 7. 스펙 마무리

- 스펙의 마지막 PR 본문에는 티켓과 함께 `Closes #<spec 이슈 번호>`도 적는다.
- 같은 PR에서 로드맵 항목에 완료를 표시하고 spec 이슈를 링크한다.
- 마지막 티켓이 PR 없이 닫는 사람 작업이면, 그 티켓을 닫을 때 spec 이슈도 댓글을 남기고 닫는다. 로드맵 갱신은 문서 PR로 한다.

## 학습 노트

학습 노트는 스펙 반복 절차에 들어 있지 않다. 사람이 필요할 때 주제를 정해 요청하면 에이전트가 쓴다.

예외로, Base UI를 감싸는 컴포넌트 스펙에서는 요청이 없어도 노트를 하나 쓴다. 그 컴포넌트의 APG 항목(키보드, 포커스 관리, ARIA 속성)을 Base UI가 어떻게 구현했는지 읽고 정리한다. 직접 구현하지 않아 줄어든 APG 학습을 메우려는 것이다([ADR-0013](./adr/0013-base-ui-as-component-foundation.md)).

- 티켓을 진행하는 중에 쓴 노트는 그 티켓 브랜치에 커밋해 같은 PR로 낸다("PR 나누기").
- 노트는 HTML로 쓴다. 주제 하나가 파일 하나다. 만드는 방법, 모듈, 태그는 [`docs/learning/README.md`](./learning/README.md)를 따른다.
- 노트는 스펙이 아니라 **카테고리** 폴더(`docs/learning/<카테고리>/`)로 나눈다. 카테고리와 파일 이름은 사람이 정한다. 에이전트는 임의로 새 카테고리를 만들지 않고, 해당 카테고리 폴더가 이미 있으면 거기에 넣는다. 카테고리를 정하기 전의 노트는 `docs/learning/` 바로 아래에 둔다.
- 개념은 글로만 설명하지 않고 모듈(흐름도, 순서도, 시간 막대, 비교 카드 등)로 도식화한다. 설정이나 입력에 따라 결과가 갈리는 개념은 인터랙션 대신 경우의 수를 모두 펼쳐 보여 준다. 맞는 모듈이 없으면 모듈을 고치거나 새로 만든다.
- 모듈이 보여 주는 동작과 수치는 출처나 직접 실행으로 확인한 것만 쓴다.
- 노트마다 다음을 적는다: 개념 설명, 이 저장소에서 그 개념이 쓰인 코드 위치, 참고한 자료의 출처.

## 완료 조건

PR마다:

- CI의 lint, format 검사, typecheck, test, build가 통과한다.
- 변환 로직(토큰 변환, 아이콘 변환)에는 Vitest 단위 테스트가 있다. 테스트 파일은 소스 옆에 `*.test.ts`로 둔다.
- 빌드 산출물(`dist`, 생성된 CSS)은 git에 넣지 않는다. 토큰 JSON(Figma 기본 export 그대로)은 넣는다.
- 새로 만들거나 사용법이 바뀐 패키지는 README에 사용법이 있다.
- 새로 만들거나 사용법이 바뀐 `react` 컴포넌트는 Storybook MDX에 사용법이 있고, `@gyeol-ui/react` README 컴포넌트 목록에 있다([코딩 규칙](./coding-standards.md)의 "컴포넌트 문서").

스펙마다:

- 로드맵에 완료를 표시했고, spec 이슈가 닫혔다.

## 의존성 버전

- 개발 의존성은 정확한 버전으로 고정한다. 자동 업데이트 도구는 쓰지 않고, Phase를 마칠 때 한 번에 올린다.
- 배포 패키지의 `peerDependencies`만 범위로 쓴다.
- 두 패키지 이상이 쓰는 개발 의존성은 `pnpm-workspace.yaml`의 `catalog`에 버전을 한 번 적고, 각 `package.json`에서는 `"catalog:"`로 받는다. 버전을 한 파일에서 올리고, 한쪽만 올려서 버전이 갈라지는 것을 막으려는 것이다. 갈라지면 깨지는 경우가 있고(예: `playwright`. CI가 한 패키지로만 chromium을 설치하고 여러 패키지가 그 브라우저를 함께 쓴다), 바로 깨지지 않아도 패키지마다 타입 검사와 테스트 동작이 조용히 달라진다(예: `typescript`, `vitest`).
- 한 패키지만 쓰더라도 `catalog`에 있는 의존성과 같은 버전으로 함께 올려야 하는 묶음은 `catalog`에 넣는다. 예: `storybook`과 `@storybook/*`, `tailwindcss`와 `@tailwindcss/*`. 버전을 올릴 때 `catalog` 한 곳만 고치면 되게 하려는 것이다.
- 새 패키지에 의존성을 더할 때 그 이름이 `catalog`에 있으면 버전 숫자 대신 `"catalog:"`를 쓴다. 한 패키지만 쓰던 개발 의존성을 다른 패키지도 쓰게 되면 그때 `catalog`으로 옮긴다.
- `private`이 아닌 배포 패키지의 `dependencies`와 `peerDependencies`는 `catalog`에 넣지 않는다. 범위와 고정 버전이 섞이지 않고, 배포되는 `package.json`에 무엇이 들어갔는지 그 파일만 보고 알 수 있게 하려는 것이다. `private` 패키지의 `dependencies`는 배포되지 않으므로 개발 의존성과 같이 다룬다.
- `overrides`는 `catalog` 값을 덮는다. CI의 `react-18` job([`architecture.md`](./architecture.md) "품질")이 이것으로 `react` 계열을 18로 바꾼다.

## Phase를 마칠 때

`/retro`로 에이전트 작업 환경(자동 검사, 코딩 규칙, 문서 포인터)을 점검하고 개선한다.
