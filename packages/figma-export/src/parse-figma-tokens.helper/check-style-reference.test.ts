import { describe, expect, it } from "vitest";
import { checkStyleReference } from "./check-style-reference.ts";
import { toToken } from "../__test__/token-fixture.ts";

const FIELDS = {
  fontFamily: "{font.family.sans}",
  fontSize: "{font.size.md}",
  fontWeight: "{font.weight.regular}",
  lineHeight: "{font.line-height.md}",
  letterSpacing: "{font.letter-spacing.normal}",
};

describe(checkStyleReference.name, () => {
  it("다섯 속성이 모두 참조면 통과하고, 참조가 아닌 속성, 빠진 속성, 쓰지 않는 속성을 알린다", () => {
    // given, when
    const violations = checkStyleReference({
      file: "Style/default.tokens.json",
      tokens: [
        toToken({
          path: "typography.body.md",
          type: "typography",
          value: FIELDS,
        }),
        toToken({
          path: "typography.body.sm",
          type: "typography",
          value: {
            ...FIELDS,
            fontSize: 14,
            letterSpacing: undefined,
            paragraphSpacing: "{spacing.4}",
          },
        }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Style/default.tokens.json",
        path: "typography.body.sm",
        rule: "style-reference",
        detail:
          "Text Style은 fontFamily, fontSize, fontWeight, lineHeight, letterSpacing 속성을 모두 변수 참조로 둔다. 변수 참조가 아닌 속성: fontSize, letterSpacing. 쓰지 않는 속성: paragraphSpacing",
      },
    ]);
  });
});
