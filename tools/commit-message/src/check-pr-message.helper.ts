import { parser, type Message, type Node } from "@conventional-commits/parser";

export type PrMessageProblem =
  | { kind: "unparsable"; bodyLine: number }
  | { kind: "unparsable-title" }
  | { kind: "unparsable-override" }
  | { kind: "breaking-change-without-bang" };

/**
 * GitHub가 squash merge로 만들 커밋 메시지(`제목 (#번호)` + 빈 줄 + PR 본문)를
 * release-please와 같은 파서로 읽어, CHANGELOG에서 빠지거나 버전을 잘못 올릴 문제를 찾는다
 */
export function checkPrMessage({
  title,
  number,
  body,
}: {
  title: string;
  number: number;
  body: string;
}): PrMessageProblem[] {
  const normalizedBody = body.replaceAll("\r\n", "\n");
  // release-please는 PR 본문에 BEGIN_COMMIT_OVERRIDE가 있으면 커밋 메시지 대신 그 안의 메시지를 읽는다
  const override = parseCommitOverride(normalizedBody);
  let ast: Message;
  try {
    ast = parser(override ?? `${title} (#${number})\n\n${normalizedBody}`);
  } catch (error) {
    if (override !== undefined) return [{ kind: "unparsable-override" }];
    const line = parseErrorLine(error);
    if (line < BODY_START_LINE) return [{ kind: "unparsable-title" }];
    return [{ kind: "unparsable", bodyLine: line - BODY_START_LINE + 1 }];
  }
  // breaking은 제목의 !로만 표시한다. 본문에 우연히 들어간 BREAKING CHANGE 줄이 버전을 올리지 않게 하려는 것이다.
  // 파서는 이 줄을 뒤에 문단이 없으면 footer로, 있으면 body로 읽는다. release-please는 둘 다 breaking으로 본다
  const summary = ast.children.find((node) => node.type === "summary");
  const rest = ast.children.filter((node) => node.type !== "summary");
  if (
    rest.some(hasBreakingChange) &&
    !(summary && hasBreakingChange(summary))
  ) {
    return [{ kind: "breaking-change-without-bang" }];
  }
  return [];
}

/** release-please(17.11 `preprocessCommitMessage`)와 같은 방식으로 override 메시지를 꺼낸다. 없거나 비면 undefined */
function parseCommitOverride(body: string): string | undefined {
  const overrideMessage = (body.split("BEGIN_COMMIT_OVERRIDE")[1] ?? "")
    .split("END_COMMIT_OVERRIDE")[0]
    ?.trim();
  return overrideMessage || undefined;
}

/** 파서의 에러 메시지(`unexpected token '(' at 6:10, …`)에서 메시지 기준 줄 번호를 꺼낸다 */
function parseErrorLine(error: unknown): number {
  const line = /at (\d+):\d+/.exec(String(error))?.[1];
  if (line === undefined) throw error;
  return Number(line);
}

/** squash 커밋 메시지에서 본문이 시작하는 줄. 1줄은 제목, 2줄은 빈 줄이다 */
const BODY_START_LINE = 3;

/** 제목의 `!`와 본문의 `BREAKING CHANGE:`/`BREAKING-CHANGE:` 줄은 모두 breaking-change 노드로 파싱된다 */
function hasBreakingChange(node: Node): boolean {
  if (node.type === "breaking-change") return true;
  return (
    "children" in node &&
    Array.isArray(node.children) &&
    node.children.some(hasBreakingChange)
  );
}
