# @gyeol-ui/commit-message

PR 제목과 본문으로 만들어질 squash 커밋 메시지(`제목 (#번호)` + 빈 줄 + 본문)를 release-please와 같은 파서(`@conventional-commits/parser`)로 검사한다. 배포하지 않는 내부 도구다.

- 파싱에 실패하면 release-please가 그 커밋을 CHANGELOG에서 뺀다. 몇 번째 줄인지 알린다.
- 제목에 `!`가 없는데 본문에 `BREAKING CHANGE:`/`BREAKING-CHANGE:` footer가 있으면 알린다.

`.github/workflows/pr-title.yml`의 PR body job이 실행한다. 로컬에서는 다음처럼 실행한다.

```sh
PR_TITLE="feat(tokens): …" PR_NUMBER=1 PR_BODY="$(cat body.md)" node tools/commit-message/src/check-pr-message.ts
```

파서 버전은 release-please가 쓰는 버전과 맞춘다. release-please가 본문 파싱 실패를 스스로 처리하는 버전(release-please #2936)을 쓰게 되면 이 검사가 필요한지 다시 본다.
