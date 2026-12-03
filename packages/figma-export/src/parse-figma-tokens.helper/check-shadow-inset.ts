import { findShadowLayers } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * Effect Style의 어느 겹에도 `inset`이 없는지 검사한다. 값이 `false`여도 위반이다.
 * 디자인 시스템은 inner shadow를 쓰지 않고, 빌드도 `inset`을 출력하지 않는다.
 */
export function checkShadowInset({
  file,
  tokens,
}: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) =>
    (findShadowLayers(token) ?? []).some((layer) => "inset" in layer)
      ? toViolation({
          file,
          token,
          rule: "shadow-inset",
          detail: "Effect Style에는 inset(inner shadow)을 두지 않는다",
        })
      : [],
  );
}
