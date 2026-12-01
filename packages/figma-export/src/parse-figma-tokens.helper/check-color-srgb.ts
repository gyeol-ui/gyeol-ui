import { isObject, isReference } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/** 색은 `srgb` 색 객체다. 참조 문자열은 참조 대상에서 검사하므로 건너뛰고, alias와 Composed Color의 `$value`(계산한 색)는 검사한다 */
export function checkColorSrgb({ file, tokens }: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) =>
    isReference(token.value) ||
    token.type !== "color" ||
    (isObject(token.value) && token.value.colorSpace === "srgb")
      ? []
      : toViolation({
          file,
          token,
          rule: "color-srgb",
          detail: `색은 srgb 색 객체({ "colorSpace": "srgb", "components": [r, g, b] })여야 한다. 지금은 ${JSON.stringify(token.value)}이다`,
        }),
  );
}
