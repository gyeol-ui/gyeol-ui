import { isObject } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";
import { STYLE_TYPES } from "./@shared/style-types.ts";

/** Style은 {@link STYLE_TYPES}의 복합 토큰만 둔다. 값은 필드를 담은 객체다 */
export function checkStyleType({ file, tokens }: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) =>
    STYLE_TYPES.some((type) => type === token.type) && isObject(token.value)
      ? []
      : toViolation({
          file,
          token,
          rule: "style-type",
          detail: `Style은 ${STYLE_TYPES.join(", ")} 복합 토큰(필드를 담은 객체)만 둔다. 지금 $type은 ${JSON.stringify(token.type) ?? "없음"}이다`,
        }),
  );
}
