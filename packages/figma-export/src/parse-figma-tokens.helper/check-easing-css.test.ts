import { describe, expect, it } from "vitest";
import { checkEasingCss } from "./check-easing-css.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkEasingCss.name, () => {
  it("cubic-bezier와 CSS 키워드는 통과하고, easing이 아닌 토큰은 건너뛴다", () => {
    // given, when
    const violations = checkEasingCss({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({
          path: "motion.easing.standard",
          value: "cubic-bezier(0.2, 0, 0, 1)",
          type: "easing",
        }),
        // back 계열은 y가 0–1 밖이다
        toToken({
          path: "motion.easing.back",
          value: "cubic-bezier(0.3, -0.5, 0.7, 1.4)",
          type: "easing",
        }),
        toToken({
          path: "motion.easing.out",
          value: "ease-out",
          type: "easing",
        }),
        toToken({
          path: "motion.easing.linear",
          value: "linear",
          type: "easing",
        }),
        toToken({ path: "spacing.4", value: 16, type: "number" }),
      ],
    });

    // then
    expect(violations).toEqual([]);
  });

  it("spring()은 CSS에서 쓸 수 없다고 알린다", () => {
    // given, when
    const violations = checkEasingCss({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({
          path: "motion.easing.bouncy",
          value: "spring(100, 16, 1)",
          type: "easing",
        }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "motion.easing.bouncy",
        rule: "easing-css",
        detail:
          'easing은 CSS에서 쓸 수 있는 cubic-bezier(x1, y1, x2, y2)나 키워드(linear, ease, ease-in, ease-out, ease-in-out)여야 한다. spring은 CSS에서 쓸 수 없다. 지금은 "spring(100, 16, 1)"이다',
      },
    ]);
  });

  it.each([
    [
      "x가 0–1 밖인 cubic-bezier",
      "cubic-bezier(1.2, 0, 0, 1)",
      '"cubic-bezier(1.2, 0, 0, 1)"',
    ],
    [
      "칸이 모자란 cubic-bezier",
      "cubic-bezier(0.2, 0, 0)",
      '"cubic-bezier(0.2, 0, 0)"',
    ],
    ["모르는 키워드", "ease-in-out-back", '"ease-in-out-back"'],
    ["문자열이 아닌 값", [0.2, 0, 0, 1], "[0.2,0,0,1]"],
  ])("%s를 알린다", (_, value, shown) => {
    // given, when
    const violations = checkEasingCss({
      file: "Primitive/default.tokens.json",
      tokens: [toToken({ path: "motion.easing.x", value, type: "easing" })],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "motion.easing.x",
        rule: "easing-css",
        detail: `easing은 CSS에서 쓸 수 있는 cubic-bezier(x1, y1, x2, y2)나 키워드(linear, ease, ease-in, ease-out, ease-in-out)여야 한다. 지금은 ${shown}이다`,
      },
    ]);
  });
});
