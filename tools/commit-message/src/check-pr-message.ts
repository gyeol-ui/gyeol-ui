import {
  findPrMessageProblems,
  type PrMessageProblem,
} from "./find-pr-message-problems.ts";

// .github/workflows/pr-title.yml이 PR 제목, 번호, 본문을 환경 변수로 넘겨 실행한다.
// 문제가 있으면 GitHub Actions error annotation으로 알리고 실패한다
const { PR_TITLE = "", PR_NUMBER = "", PR_BODY = "" } = process.env;

const problems = findPrMessageProblems({
  title: PR_TITLE,
  number: Number(PR_NUMBER),
  body: PR_BODY,
});

for (const problem of problems) {
  console.log(`::error title=PR 본문::${toErrorMessage(problem)}`);
}
process.exitCode = problems.length > 0 ? 1 : 0;

function toErrorMessage(problem: PrMessageProblem): string {
  if (problem.kind === "unparsable") {
    return `본문 ${problem.bodyLine}번째 줄을 release-please가 파싱하지 못해 이 PR이 CHANGELOG에서 빠진다. 그 줄을 한 칸 들여쓰거나 앞에 "- "를 붙인다(코드 블록 안이라도 마찬가지다)`;
  }
  return `본문에 BREAKING CHANGE footer가 있는데 제목에 !가 없다. breaking이면 제목에 !를 붙이고(예: feat(tokens)!: …), 아니면 그 줄을 한 칸 들여쓴다`;
}
