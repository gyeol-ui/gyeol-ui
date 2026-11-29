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
    return `BEGIN_COMMIT_OVERRIDE 안의 메시지를 release-please가 파싱하지 못해 이 PR이 CHANGELOG에서 빠진다. 문제 줄을 한 칸 들여쓰거나 앞에 "- "를 붙인다`;
  }
  if (problem.kind === "unparsable") {
    return `본문 ${problem.bodyLine}번째 줄을 release-please가 파싱하지 못해 이 PR이 CHANGELOG에서 빠진다. 그 줄을 한 칸 들여쓰거나 앞에 "- "를 붙인다(코드 블록 안이라도 마찬가지다)`;
  }
  return `본문에 BREAKING CHANGE 줄이 있는데 제목에 !가 없다. breaking이면 제목에 !를 붙이고(예: feat(tokens)!: …), 아니면 그 줄을 한 칸 들여쓴다`;
}
