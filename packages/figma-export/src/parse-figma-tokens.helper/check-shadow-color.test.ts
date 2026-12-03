import { describe, expect, it } from "vitest";
import { checkShadowColor } from "./check-shadow-color.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkShadowColor.name, () => {
  it("모든 겹의 color가 shadow Role을 가리키면 통과하고, 다른 Role이나 Primitive를 가리키는 겹을 모아 알린다", () => {
    // given, when
    const violations = checkShadowColor({
      file: "Style/default.tokens.json",
      tokens: [
        toToken({
          path: "shadow.raised",
          type: "shadow",
          value: { color: "{shadow-default}" },
        }),
        toToken({
          path: "shadow.plain",
          type: "shadow",
          value: { color: "{shadow}" },
        }),
        toToken({
          path: "shadow.modal",
          type: "shadow",
          value: [
            { color: "{shadow-default}" },
            { color: "{bg-surface}" },
            { color: "{color.black}" },
          ],
        }),
        toToken({
          path: "shadow.primitive",
          type: "shadow",
          value: { color: "{shadow.color.black}" },
        }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Style/default.tokens.json",
        path: "shadow.modal",
        rule: "shadow-color",
        detail:
          "Effect Style의 color는 Semantic shadow Role을 가리켜야 한다. 지금은 bg-surface, color.black다",
      },
      {
        file: "Style/default.tokens.json",
        path: "shadow.primitive",
        rule: "shadow-color",
        detail:
          "Effect Style의 color는 Semantic shadow Role을 가리켜야 한다. 지금은 shadow.color.black다",
      },
    ]);
  });
});
