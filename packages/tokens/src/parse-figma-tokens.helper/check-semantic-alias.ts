// 검사 규칙 `semantic-alias`. parse-figma-tokens.ts가 쓰는 순수 함수이고, 입력과 출력은 check-semantic-alias.test.ts에서 볼 수 있다.
import {
  findAliasTarget,
  findComposedColor,
  hasComposedColor,
} from "../read-figma-export.ts";
import { type TokenFile, toViolation, type Violation } from "./rule.ts";

/**
 * Semantic은 모든 칸이 Primitive나 다른 Semantic을 가리키는 alias나 Composed Color다.
 * Composed Color는 `colorArg`가 alias이고 `opacityArg`가 숫자여야 한다. 투명도 자리에 변수를 건 것은 지원하지 않는다.
 */
export function checkSemanticAlias({ file, tokens }: TokenFile): Violation[] {
  return tokens.flatMap((token) => {
    const rule = "semantic-alias";
    if (hasComposedColor(token)) {
      if (findComposedColor(token) !== undefined) return [];
      return toViolation({
        file,
        token,
        rule,
        detail:
          "Composed Color는 색 자리에 alias를, 투명도 자리에 숫자를 둔다. 투명도 자리의 변수는 지원하지 않는다",
      });
    }
    if (findAliasTarget(token) !== undefined) return [];
    return toViolation({
      file,
      token,
      rule,
      detail:
        "Semantic은 Primitive나 다른 Semantic을 가리키는 alias나 Composed Color여야 한다",
    });
  });
}
