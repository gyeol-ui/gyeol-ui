import { describe, expect, it } from "vitest";
import { checkTypographyFontFamily } from "./check-typography-font-family.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkTypographyFontFamily.name, () => {
  it("font.family.sans가 아닌 글꼴을 가리키는 fontFamily를 알리고, 참조가 아닌 속성은 건너뛴다", () => {
    // given, when
    const violations = checkTypographyFontFamily({
      file: "Style/default.tokens.json",
      tokens: [
        toToken({
          path: "typography.body.md",
          type: "typography",
          value: { fontFamily: "{font.family.sans}" },
        }),
        toToken({
          path: "typography.code.md",
          type: "typography",
          value: { fontFamily: "{font.family.mono}" },
        }),
        toToken({
          path: "typography.body.sm",
          type: "typography",
          value: { fontFamily: "Pretendard" },
        }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Style/default.tokens.json",
        path: "typography.code.md",
        rule: "typography-font-family",
        detail:
          "fontFamily는 font.family.sans를 가리켜야 한다. 지금은 font.family.mono다",
      },
    ]);
  });
});
