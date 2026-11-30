// 검사 규칙 `color-srgb`. parse-figma-tokens.ts가 쓰는 순수 함수이고, 입력과 출력은 check-color-srgb.test.ts에서 볼 수 있다.
import { isObject, isReference } from "../read-figma-export.ts";
import { type TokenFile, toViolation, type Violation } from "./rule.ts";

/** 색은 `srgb` 색 객체다. 참조 문자열은 참조 대상에서 검사하므로 건너뛰고, alias와 Composed Color의 `$value`(계산한 색)는 검사한다 */
export function checkColorSrgb({ file, tokens }: TokenFile): Violation[] {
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
