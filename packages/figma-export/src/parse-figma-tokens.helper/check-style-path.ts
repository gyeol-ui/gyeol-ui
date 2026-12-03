import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";
import { STYLE_TYPES } from "./@shared/style-types.ts";

/**
 * Style 토큰의 경로가 `<$type>.<그룹>.<크기>` 세 조각인지 검사한다. 예: `$type`이 `typography`면 `typography.body.md`.
 * Figma의 Style 이름은 `body/md`처럼 그룹과 크기뿐이고, 플러그인이 내보낼 때 맨 앞에 `$type`을 붙이기 때문이다.
 * `$type`이 Style에 둘 수 없는 타입이면 검사하지 않는다. 그 토큰은 `style-type` 규칙이 이미 위반으로 알린다.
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
