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
  it("다섯 필드가 모두 참조면 통과하고, 참조가 아닌 필드, 빠진 필드, 쓰지 않는 필드를 알린다", () => {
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
          "Text Style은 fontFamily, fontSize, fontWeight, lineHeight, letterSpacing 필드를 모두 변수 참조로 둔다. 변수 참조가 아닌 필드: fontSize, letterSpacing. 쓰지 않는 필드: paragraphSpacing",
      },
    ]);
  });
});
