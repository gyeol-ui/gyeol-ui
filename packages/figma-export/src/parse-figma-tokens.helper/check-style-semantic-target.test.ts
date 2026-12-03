import { describe, expect, it } from "vitest";
import { checkStyleSemanticTarget } from "./check-style-semantic-target.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkStyleSemanticTarget.name, () => {
  it("Effect Style의 color가 Semantic을 가리키면 통과하고, 다른 필드가 Semantic을 가리키면 그 필드를 모아 알린다", () => {
    // given, when
    const violations = checkStyleSemanticTarget({
      tokenFile: {
        file: "Style/default.tokens.json",
        tokens: [
          toToken({
            path: "shadow.raised",
            type: "shadow",
            value: { color: "{shadow-default}", blur: "{shadow.blur.sm}" },
          }),
          toToken({
            path: "shadow.modal",
            type: "shadow",
            value: [
              { color: "{shadow-default}" },
              { blur: "{shadow-default}" },
            ],
          }),
          toToken({
            path: "typography.body.md",
            type: "typography",
            value: {
              fontSize: "{bg-surface}",
              lineHeight: "{font.line-height.md}",
            },
          }),
        ],
      },
      semantic: new Set(["shadow-default", "bg-surface"]),
    });

    // then
    expect(violations).toEqual([
      {
        file: "Style/default.tokens.json",
        path: "shadow.modal",
        rule: "style-semantic-target",
        detail:
          "Semantic은 Effect Style의 color만 가리킬 수 있다. 지금은 blur → shadow-default다",
      },
      {
        file: "Style/default.tokens.json",
        path: "typography.body.md",
        rule: "style-semantic-target",
        detail:
          "Semantic은 Effect Style의 color만 가리킬 수 있다. 지금은 fontSize → bg-surface다",
      },
    ]);
  });
});
