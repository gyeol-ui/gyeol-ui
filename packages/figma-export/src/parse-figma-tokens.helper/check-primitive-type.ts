import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * Primitive 토큰의 `$type`이 빌드가 처리할 수 있는 타입(`color`, `number`, `string`, `duration`, `easing`)인지 검사한다.
 * 그중 `duration`은 `motion.duration.*`, `easing`은 `motion.easing.*`, `string`(글꼴 이름)은 `font.*` 경로에만 있어야 한다.
 * Tailwind 클래스는 경로로 정해지므로, 예를 들어 `motion.easing.fast`에 duration을 두면 `ease-fast` 클래스에 시간이 들어간다.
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

/** 정해진 경로 아래에만 둘 수 있는 타입 → 그 경로 */
const TYPE_GROUPS: Partial<
  Record<(typeof PRIMITIVE_TYPES)[number], readonly string[]>
> = {
  duration: ["motion", "duration"],
  easing: ["motion", "easing"],
  string: ["font"],
};
