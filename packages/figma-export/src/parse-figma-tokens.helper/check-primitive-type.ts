import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * Primitive의 `$type`은 {@link PRIMITIVE_TYPES} 중 하나다. 빌드가 아는 타입만 들어오게 한다.
 * 범주가 정해진 타입(`duration`, `easing`)은 그 범주(경로의 첫 칸)에서만 허용한다. `number`의 범주는 `number-category`가 본다.
 */
export function checkPrimitiveType({
  file,
  tokens,
}: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) => {
    const rule = "primitive-type";
    const type = PRIMITIVE_TYPES.find((candidate) => candidate === token.type);
    if (type === undefined) {
      return toViolation({
        file,
        token,
        rule,
        detail: `Primitive의 $type은 ${PRIMITIVE_TYPES.join(", ")} 중 하나여야 한다. 지금은 ${JSON.stringify(token.type) ?? "없음"}이다`,
      });
    }
    const category = TYPE_CATEGORIES[type];
    if (category !== undefined && token.path[0] !== category) {
      return toViolation({
        file,
        token,
        rule,
        detail: `${type}은 범주가 ${category}일 때만 쓸 수 있다`,
      });
    }
    return [];
  });
}

const PRIMITIVE_TYPES = ["color", "number", "duration", "easing"] as const;

/** 한 범주에서만 쓰는 타입 → 그 범주 */
const TYPE_CATEGORIES: Partial<
  Record<(typeof PRIMITIVE_TYPES)[number], string>
> = {
  duration: "motion",
  easing: "motion",
};
