// 검사 규칙 `reference-no-cycle`. parse-figma-tokens.ts가 쓰는 순수 함수이고, 입력과 출력은 check-reference-no-cycle.test.ts에서 볼 수 있다.
import { findReferences, joinTokenPath } from "../read-figma-export.ts";
import { type TokenFile, toViolation, type Violation } from "./rule.ts";

/**
 * 참조에 순환이 없어야 한다. 순환은 Semantic끼리만 생긴다(Primitive는 참조하지 않는다).
 * 찾은 순환을 알리는 위치는 순환에 든 토큰 중 파일에서 가장 앞의 토큰이다.
 * 한 번 다 따라간 토큰은 다시 따라가지 않으므로, 토큰을 함께 쓰는 순환이 여럿이면 일부만 나올 수 있다.
 * 순환이 하나라도 있으면 반드시 하나 이상 나온다.
 */
export function checkReferenceNoCycle({
  file,
  tokens,
}: TokenFile): Violation[] {
  const byPath = new Map(tokens.map((token) => [joinTokenPath(token), token]));
  const order = [...byPath.keys()];
  const findNextPaths = (path: string): string[] =>
    findReferences(byPath.get(path)!).filter((next) => byPath.has(next));

  const violations: Violation[] = [];
  const done = new Set<string>();
  // 깊이 우선으로 따라가며, 지금 따라가는 중인 경로(stack)로 돌아오면 순환이다
  const visit = ({
    path,
    stack,
  }: {
    path: string;
    stack: readonly string[];
  }): void => {
    if (done.has(path)) return;
    const start = stack.indexOf(path);
    if (start !== -1) {
      // 순환을 파일에서 가장 앞의 토큰부터 시작하도록 돌린다
      const found = stack.slice(start);
      const first = found.reduce((a, b) =>
        order.indexOf(a) <= order.indexOf(b) ? a : b,
      );
      const at = found.indexOf(first);
      const cycle = [...found.slice(at), ...found.slice(0, at)];
      violations.push(
        toViolation({
          file,
          token: byPath.get(cycle[0]!)!,
          rule: "reference-no-cycle",
          detail: `참조가 순환한다: ${[...cycle, cycle[0]].join(" → ")}`,
        }),
      );
      return;
    }
    for (const next of findNextPaths(path)) {
      visit({ path: next, stack: [...stack, path] });
    }
    done.add(path);
  };
  for (const path of byPath.keys()) visit({ path, stack: [] });
  return violations;
}
