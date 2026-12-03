import { describe, expect, it } from "vitest";
import { checkNumberCategory } from "./check-number-category.ts";
import { toToken } from "../__test__/token-fixture.ts";

const WHITE = { colorSpace: "srgb", components: [1, 1, 1] };

describe(checkNumberCategory.name, () => {
  it("spacing, radius, border, outline, font, shadow 밖의 number를 알리고, 참조와 number가 아닌 토큰은 건너뛴다", () => {
    // given, when
    const violations = checkNumberCategory({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "spacing.4", value: 16, type: "number" }),
        toToken({ path: "radius.md", value: 6, type: "number" }),
        toToken({ path: "border.width.default", value: 1, type: "number" }),
        toToken({ path: "outline.width.focus", value: 2, type: "number" }),
        toToken({ path: "font.size.md", value: 16, type: "number" }),
        toToken({ path: "shadow.blur.sm", value: 2, type: "number" }),
        toToken({ path: "opacity.50", value: 50, type: "number" }),
        toToken({ path: "size.base", value: "{spacing.4}", type: "number" }),
        toToken({ path: "color.white", value: WHITE }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "opacity.50",
        rule: "number-category",
        detail:
          "number는 범주가 spacing, radius, border, outline, font, shadow일 때만 쓸 수 있다",
      },
    ]);
  });
});
