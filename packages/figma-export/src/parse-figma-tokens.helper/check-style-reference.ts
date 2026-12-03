import {
  isObject,
  isReference,
  TYPOGRAPHY_FIELDS,
} from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * Text Style마다 다섯 필드({@link TYPOGRAPHY_FIELDS})가 빠짐없이 있고 그 밖의 필드는 없는지,
 * 모든 필드 값이 숫자가 아니라 변수 참조(`"fontSize": "{font.size.md}"`)인지 검사한다.
 */
export function checkStyleReference({
  file,
  tokens,
}: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) => {
    if (token.type !== "typography" || !isObject(token.value)) return [];
    const { value } = token;
    // 빠진 필드도 참조가 아니므로 여기에 들어간다.
    // 숫자를 직접 적으면 Primitive와의 연결이 끊긴다. 예: body/md가 `"fontSize": 16`이면
    // 디자이너가 font.size.md를 16에서 17로 바꿔도 `"{font.size.md}"`를 가리키는 다른 Style만 17이 되고 body/md는 16으로 남는다.
    const notReferences = TYPOGRAPHY_FIELDS.filter(
      (field) => !isReference(value[field]),
    );
    const extras = Object.keys(value).filter(
      (key) => !TYPOGRAPHY_FIELDS.some((field) => field === key),
    );
    const problems = [
      ...(notReferences.length > 0
        ? [`변수 참조가 아닌 필드: ${notReferences.join(", ")}`]
        : []),
      ...(extras.length > 0 ? [`쓰지 않는 필드: ${extras.join(", ")}`] : []),
    ];
    return problems.length === 0
      ? []
      : toViolation({
          file,
          token,
          rule: "style-reference",
          detail: `Text Style은 ${TYPOGRAPHY_FIELDS.join(", ")} 필드를 모두 변수 참조로 둔다. ${problems.join(". ")}`,
        });
  });
}
