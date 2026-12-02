import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";
import { STYLE_TYPES } from "./@shared/style-types.ts";

/**
 * Style 경로는 `<범주>.<그룹>.<크기>`이고 범주는 토큰의 `$type`과 같다(`typography.body.md`).
 * Figma Style 이름(`body/md`) 앞에 플러그인이 범주를 붙인다. `$type`이 Style 타입이 아니면 `style-type`이 알리므로 건너뛴다.
 */
export function checkStylePath({ file, tokens }: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) => {
    const type = STYLE_TYPES.find((candidate) => candidate === token.type);
    if (type === undefined) return [];
    return token.path[0] === type && token.path.length === 3
      ? []
      : toViolation({
          file,
          token,
          rule: "style-path",
          detail: `${type} Style의 경로는 ${type}.<그룹>.<크기>여야 한다`,
        });
  });
}
