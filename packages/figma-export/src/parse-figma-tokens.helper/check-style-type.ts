import { findShadowLayers, isObject } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";
import { STYLE_TYPES } from "./@shared/style-types.ts";

/**
 * Style 파일의 토큰이 모두 Text Style(`"$type": "typography"`)이나 Effect Style(`"$type": "shadow"`)이고, 값이 필드를 담은 객체인지 검사한다.
 * Effect Style은 여러 겹을 담은 객체 배열도 된다(DTCG `shadow` 배열).
 * 예: `{ "$type": "typography", "$value": { "fontSize": "{font.size.md}", … } }`는 통과하고, `"$type": "color"`이거나 값이 문자열이면 위반이다.
 */
export function checkStyleType({ file, tokens }: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) =>
    (token.type === "typography" && isObject(token.value)) ||
    findShadowLayers(token) !== undefined
      ? []
      : toViolation({
          file,
          token,
          rule: "style-type",
          detail: `Style은 ${STYLE_TYPES.join(", ")} 복합 토큰(필드를 담은 객체. shadow는 그 배열도 된다)만 둔다. 지금 $type은 ${JSON.stringify(token.type) ?? "없음"}이다`,
        }),
  );
}
