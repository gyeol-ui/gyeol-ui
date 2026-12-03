import { describe, expect, it } from "vitest";
import { checkTypographyLineHeight } from "./check-typography-line-height.ts";
import { toToken } from "../__test__/token-fixture.ts";

/** `lineHeight` 필드만 가진 Text Style */
const toStyle = (path: string, lineHeight: string) =>
  toToken({ path, type: "typography", value: { lineHeight } });

describe(checkTypographyLineHeight.name, () => {
  it("font.line-height Primitive를 가리키면 통과하고, 다른 Primitive(간격, 글자 크기, 굵기, 글꼴)를 가리키면 알린다. 없는 대상은 건너뛴다", () => {
    // given
    const referable = [
      toToken({ path: "font.line-height.md", type: "number", value: 24 }),
      toToken({ path: "font.weight.regular", type: "number", value: 400 }),
      toToken({ path: "font.size.md", type: "number", value: 16 }),
      toToken({ path: "spacing.6", type: "number", value: 24 }),
      toToken({
        path: "font.family.sans",
        type: "string",
        value: "Pretendard",
      }),
    ];

    // when
    const violations = checkTypographyLineHeight({
      tokenFile: {
        file: "Style/default.tokens.json",
        tokens: [
          toStyle("typography.body.md", "{font.line-height.md}"),
          toStyle("typography.body.sm", "{font.weight.regular}"),
          toStyle("typography.body.lg", "{font.family.sans}"),
          toStyle("typography.body.xl", "{font.line-height.xl}"),
          toStyle("typography.caption.md", "{font.size.md}"),
          toStyle("typography.caption.sm", "{spacing.6}"),
        ],
      },
      referable,
    });

    // then
    expect(violations).toEqual([
      {
        file: "Style/default.tokens.json",
        path: "typography.body.sm",
        rule: "typography-line-height",
        detail:
          "lineHeight는 font.line-height.* Primitive를 가리켜야 한다. 지금은 font.weight.regular다",
      },
      {
        file: "Style/default.tokens.json",
        path: "typography.body.lg",
        rule: "typography-line-height",
        detail:
          "lineHeight는 font.line-height.* Primitive를 가리켜야 한다. 지금은 font.family.sans다",
      },
      {
        file: "Style/default.tokens.json",
        path: "typography.caption.md",
        rule: "typography-line-height",
        detail:
          "lineHeight는 font.line-height.* Primitive를 가리켜야 한다. 지금은 font.size.md다",
      },
      {
        file: "Style/default.tokens.json",
        path: "typography.caption.sm",
        rule: "typography-line-height",
        detail:
          "lineHeight는 font.line-height.* Primitive를 가리켜야 한다. 지금은 spacing.6다",
      },
    ]);
  });
});
