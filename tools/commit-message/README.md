# @gyeol-ui/commit-message

PR 제목과 본문으로 만들어질 squash 커밋 메시지(`제목 (#번호)` + 빈 줄 + 본문)를 release-please와 같은 파서(`@conventional-commits/parser`)로 검사한다. 배포하지 않는 내부 도구다.

무엇을 막고 어떻게 고치는지는 [workflow](../../docs/workflow.md) "6. merge"를 따른다.

`.github/workflows/pr-title.yml`의 PR body job이 실행한다. 로컬에서는 다음처럼 실행한다.

```sh
PR_TITLE="feat(tokens): …" PR_NUMBER=1 PR_BODY="$(cat body.md)" node tools/commit-message/src/check-pr-message.ts
```

PR 본문에 `BEGIN_COMMIT_OVERRIDE`가 있으면 release-please처럼 그 안의 메시지만 검사한다. release-please가 본문을 여러 커밋으로 나누는 경우(빈 줄 다음에 `fix: `처럼 시작하는 문단, `BEGIN_NESTED_COMMIT`)는 따로 다루지 않는다.

파서 버전은 release-please가 쓰는 버전과 맞춘다. release-please가 본문 파싱 실패를 스스로 처리하는 버전(release-please #2936)을 쓰게 되면 이 검사가 필요한지 다시 본다.
