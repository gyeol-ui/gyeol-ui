import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * Primitive의 `$type`은 {@link PRIMITIVE_TYPES} 중 하나다. 빌드가 아는 타입만 들어오게 한다.
 * 자리가 정해진 타입(`duration`, `easing`, `string`)은 그 경로 아래(`motion.duration.*`, `font.*`)에서만 허용한다. `number`의 범주는 `number-category`가 본다.
 * Tailwind 테마가 경로로 namespace를 정하므로, 타입과 경로가 엇갈리면 `--ease-*`에 시간이 들어가는 식으로 깨진 클래스가 생긴다.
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
    const group = TYPE_GROUPS[type];
    if (
      group !== undefined &&
      !group.every((name, index) => token.path[index] === name)
    ) {
      return toViolation({
        file,
        token,
        rule,
        detail: `${type}은 경로가 ${group.join(".")}.*일 때만 쓸 수 있다`,
      });
    }
    return [];
  });
}

const PRIMITIVE_TYPES = [
  "color",
  "number",
  "string",
  "duration",
  "easing",
] as const;

/** 정해진 자리에서만 쓰는 타입 → 그 자리의 경로(범주/그룹). `string`은 글꼴 이름(`font.family.*`)뿐이다 */
const TYPE_GROUPS: Partial<
  Record<(typeof PRIMITIVE_TYPES)[number], readonly string[]>
> = {
  duration: ["motion", "duration"],
  easing: ["motion", "easing"],
  string: ["font"],
};
