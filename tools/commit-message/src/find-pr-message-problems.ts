import { parser, type Message, type Node } from "@conventional-commits/parser";

export type PrMessageProblem =
  | { kind: "unparsable"; bodyLine: number }
  | { kind: "breaking-footer-without-bang" };

/** squash 커밋 메시지에서 본문이 시작하는 줄. 1줄은 제목, 2줄은 빈 줄이다 */
const BODY_START_LINE = 3;

/**
 * GitHub가 squash merge로 만들 커밋 메시지(`제목 (#번호)` + 빈 줄 + PR 본문)를
 * release-please와 같은 파서로 읽어, CHANGELOG에서 빠지거나 버전을 잘못 올릴 문제를 찾는다
 */
export function findPrMessageProblems({
  title,
  number,
  body,
}: {
  title: string;
  number: number;
  body: string;
}): PrMessageProblem[] {
  const message = `${title} (#${number})\n\n${body.replaceAll("\r\n", "\n")}`;
  let ast: Message;
  try {
    ast = parser(message);
  } catch (error) {
    return [
      {
        kind: "unparsable",
        bodyLine: findErrorLine(error) - BODY_START_LINE + 1,
      },
    ];
  }
  // breaking은 제목의 !로만 표시한다. 본문에 우연히 들어간 footer가 버전을 올리지 않게 하려는 것이다
  const footers = ast.children.filter((node) => node.type === "footer");
  const summary = ast.children.find((node) => node.type === "summary");
  if (
    footers.some(containsBreakingChange) &&
    !(summary && containsBreakingChange(summary))
  ) {
    return [{ kind: "breaking-footer-without-bang" }];
  }
  return [];
}

/** 제목의 `!`와 footer의 `BREAKING CHANGE`/`BREAKING-CHANGE`는 모두 breaking-change 노드로 파싱된다 */
function containsBreakingChange(node: Node): boolean {
  if (node.type === "breaking-change") return true;
  return (
    "children" in node &&
    Array.isArray(node.children) &&
    node.children.some(containsBreakingChange)
  );
}

/** 파서의 에러 메시지(`unexpected token '(' at 6:10, …`)에서 메시지 기준 줄 번호를 꺼낸다 */
function findErrorLine(error: unknown): number {
  const line = /at (\d+):\d+/.exec(String(error))?.[1];
  if (line === undefined) throw error;
  return Number(line);
}
