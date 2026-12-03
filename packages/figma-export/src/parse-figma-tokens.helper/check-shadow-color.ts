import { findShadowReferences } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * Effect Style의 모든 겹의 `color`가 Semantic `shadow` Role(`shadow-default`처럼 이름이 `shadow`이거나 `shadow-`로 시작하는 토큰)을 가리키는지 검사한다.
 * Primitive 색이나 다른 Role을 가리키면 그림자 색이 Color Scheme을 따르지 않거나, 배경색을 바꿀 때 그림자까지 바뀐다.
 * 이름만 보고, 그 이름의 토큰이 있는지는 보지 않는다.
 */
export function checkShadowColor({
  file,
  tokens,
}: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) => {
    const colors = findShadowReferences(token).flatMap(({ color }) =>
      color === undefined ? [] : [color],
    );
    const wrong = colors.filter((color) => !SHADOW_ROLE.test(color));
    return wrong.length === 0
      ? []
      : toViolation({
          file,
          token,
          rule: "shadow-color",
          detail: `Effect Style의 color는 Semantic shadow Role을 가리켜야 한다. 지금은 ${wrong.join(", ")}다`,
        });
  });
}

/** Semantic `shadow` Role의 토큰 경로. Semantic은 그룹이 없으므로 `.`가 없다 */
const SHADOW_ROLE = /^shadow(-[^.]+)?$/;
