import { isObject } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";
import { STYLE_TYPES } from "./@shared/style-types.ts";

/**
 * Style 파일의 토큰이 모두 Text Style(`"$type": "typography"`)이고, 값이 필드를 담은 객체인지 검사한다.
 * 예: `{ "$type": "typography", "$value": { "fontSize": "{font.size.md}", … } }`는 통과하고, `"$type": "color"`이거나 값이 문자열이면 위반이다.
 */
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
