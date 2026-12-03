import { describe, expect, it } from "vitest";
import { checkShadowInset } from "./check-shadow-inset.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkShadowInset.name, () => {
  it("어느 겹에든 inset이 있으면 값과 관계없이 알리고, inset이 없는 그림자와 다른 타입은 건너뛴다", () => {
    // given, when
    const violations = checkShadowInset({
      file: "Style/default.tokens.json",
      tokens: [
        toToken({
          path: "shadow.raised",
          type: "shadow",
          value: { blur: "{shadow.blur.sm}" },
        }),
        toToken({
          path: "shadow.inner",
          type: "shadow",
          value: [{}, { inset: true }],
        }),
        toToken({
          path: "shadow.flat",
          type: "shadow",
          value: { inset: false },
        }),
        toToken({
          path: "typography.body.md",
          type: "typography",
          value: { inset: true },
        }),
      ],
    });

    // then
    const detail = "Effect Style에는 inset(inner shadow)을 두지 않는다";
    expect(violations).toEqual([
      {
        file: "Style/default.tokens.json",
        path: "shadow.inner",
        rule: "shadow-inset",
        detail,
      },
      {
        file: "Style/default.tokens.json",
        path: "shadow.flat",
        rule: "shadow-inset",
        detail,
      },
    ]);
  });
});
