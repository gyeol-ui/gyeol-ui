import {
  findAliasTarget,
  hasAliasData,
  hasComposedColor,
  isReference,
} from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/** Primitive는 실제 값만 둔다. alias와 Composed Color를 쓰지 않는다. 색 값 자체의 alpha는 실제 값이라 허용한다 */
export function checkPrimitiveRealValue({
  file,
  tokens,
}: TokenFile): TokenViolation[] {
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
