import {
  checkPrMessage,
  type PrMessageProblem,
} from "./check-pr-message.helper.ts";

// .github/workflows/pr-title.yml이 PR 제목, 번호, 본문을 환경 변수로 넘겨 실행한다.
// 문제가 있으면 GitHub Actions error annotation으로 알리고 실패한다
const { PR_TITLE = "", PR_NUMBER = "", PR_BODY = "" } = process.env;

const problems = checkPrMessage({
  title: PR_TITLE,
  number: Number(PR_NUMBER),
  body: PR_BODY,
});

for (const problem of problems) {
  console.log(`::error title=PR 본문::${formatProblem(problem)}`);
}
process.exitCode = problems.length > 0 ? 1 : 0;

function formatProblem(problem: PrMessageProblem): string {
  if (problem.kind === "unparsable-title") {
    return `제목을 release-please가 파싱하지 못해 이 PR이 CHANGELOG에서 빠진다. 제목을 Conventional Commit 형식으로 고친다`;
  }
  if (problem.kind === "unparsable-override") {
    return `본문에 BEGIN_COMMIT_OVERRIDE가 있어 release-please가 그 뒤의 글을 커밋 메시지로 쓰는데, 파싱하지 못해 이 PR이 CHANGELOG에서 빠진다. override를 쓰려던 것이면 그 안의 문제 줄을 고치고, 설명하려고 언급한 것이면 밑줄을 \\_로 이스케이프한다(BEGIN\\_COMMIT\\_OVERRIDE)`;
  }
  if (problem.kind === "unparsable") {
    return `본문 ${problem.bodyLine}번째 줄을 release-please가 파싱하지 못해 이 PR이 CHANGELOG에서 빠진다. 그 줄을 한 칸 들여쓰거나 앞에 "- "를 붙인다(코드 블록 안이라도 마찬가지다)`;
  }
  return `본문에 BREAKING CHANGE 줄이 있는데 제목에 !가 없다. breaking이면 제목에 !를 붙이고(예: feat(tokens)!: …), 아니면 그 줄을 한 칸 들여쓴다`;
}
