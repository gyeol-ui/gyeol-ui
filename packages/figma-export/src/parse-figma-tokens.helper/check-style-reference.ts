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
 * Text Style은 {@link TYPOGRAPHY_FIELDS}의 필드를 모두, 그 필드만 가지고, 모든 필드가 변수를 가리키는 참조(`{font.size.md}`)다.
 * 값이 Style 안에 숨지 않고 토큰 JSON diff에서 어떤 Primitive가 바뀌었는지 보이게 하려는 것이다.
 * 참조 대상이 있는지는 `reference-exists`가 본다.
 */
export function checkStyleReference({
  file,
  tokens,
}: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) => {
    if (token.type !== "typography" || !isObject(token.value)) return [];
    const { value } = token;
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
