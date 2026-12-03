import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";
import { STYLE_PATH_NAMES, STYLE_TYPES } from "./@shared/style-types.ts";

/**
 * Style 토큰의 경로가 `$type`으로 시작하고 {@link STYLE_PATH_NAMES}의 조각이 뒤따르는지 검사한다.
 * 예: Text Style은 `typography.body.md`(`typography.<그룹>.<크기>`), Effect Style은 `shadow.raised`(`shadow.<이름>`).
 * Figma의 Style 이름은 `body/md`, `raised`처럼 범주가 없고, 플러그인이 내보낼 때 맨 앞에 `$type`을 붙이기 때문이다.
 */
export function checkStylePath({ file, tokens }: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) => {
    const type = STYLE_TYPES.find((candidate) => candidate === token.type);
    if (type === undefined) return [];
    const names = STYLE_PATH_NAMES[type];
    return token.path[0] === type && token.path.length === names.length + 1
      ? []
      : toViolation({
          file,
          token,
          rule: "style-path",
          detail: `${type} Style의 경로는 ${[type, ...names.map((name) => `<${name}>`)].join(".")}여야 한다`,
        });
  });
}
