// 검사 규칙 `semantic-color`. parse-figma-tokens.ts가 쓰는 순수 함수이고, 입력과 출력은 check-semantic-color.test.ts에서 볼 수 있다.
import { type TokenFile, toViolation, type Violation } from "./rule.ts";

/** Semantic의 타입은 색만 허용한다 */
export function checkSemanticColor({ file, tokens }: TokenFile): Violation[] {
  return tokens.flatMap((token) =>
    token.type === "color"
      ? []
      : toViolation({
          file,
          token,
          rule: "semantic-color",
          detail: `Semantic의 $type은 color여야 한다. 지금은 ${JSON.stringify(token.type) ?? "없음"}이다`,
        }),
  );
}
