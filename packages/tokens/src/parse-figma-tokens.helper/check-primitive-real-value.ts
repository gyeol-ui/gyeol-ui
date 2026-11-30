// 검사 규칙 `primitive-real-value`. parse-figma-tokens.ts가 쓰는 순수 함수이고, 입력과 출력은 check-primitive-real-value.test.ts에서 볼 수 있다.
import {
  findAliasTarget,
  hasAliasData,
  hasComposedColor,
  isReference,
} from "../read-figma-export.ts";
import { type TokenFile, toViolation, type Violation } from "./rule.ts";

/** Primitive는 실제 값만 둔다. alias와 Composed Color를 쓰지 않는다. 색 값 자체의 alpha는 실제 값이라 허용한다 */
export function checkPrimitiveRealValue({
  file,
  tokens,
}: TokenFile): Violation[] {
  return tokens.flatMap((token) => {
    const rule = "primitive-real-value";
    if (isReference(token.value) || hasAliasData(token)) {
      return toViolation({
        file,
        token,
        rule,
        detail: `Primitive는 실제 값만 둔다. alias(${findAliasTarget(token) ?? "대상 없음"})를 쓸 수 없다`,
      });
    }
    if (hasComposedColor(token)) {
      return toViolation({
        file,
        token,
        rule,
        detail: "Primitive는 실제 값만 둔다. Composed Color를 쓸 수 없다",
      });
    }
    return [];
  });
}
