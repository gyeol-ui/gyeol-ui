import { describe, expect, it } from "vitest";
import { toTypographyToken } from "./typography-token.ts";

describe(toTypographyToken.name, () => {
  it("Style 이름으로 typography 공개 토큰과 속성별 CSS 변수를 만든다", () => {
    // given, when
    const token = toTypographyToken("body.md");

    // then
    expect(token).toEqual({
      path: "typography.body.md",
      type: "typography",
      cssVariables: {
        fontFamily: "--gyeol-typography-body-md-font-family",
        fontSize: "--gyeol-typography-body-md-font-size",
        fontWeight: "--gyeol-typography-body-md-font-weight",
        lineHeight: "--gyeol-typography-body-md-line-height",
        letterSpacing: "--gyeol-typography-body-md-letter-spacing",
      },
    });
  });
});
