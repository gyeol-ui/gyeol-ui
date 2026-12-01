import { describe, expect, it } from "vitest";
import { checkSemanticColor } from "./check-semantic-color.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkSemanticColor.name, () => {
  it("$type이 color가 아니거나 없는 토큰을 알린다", () => {
    // given, when
    const violations = checkSemanticColor({
      file: "Semantic/light.tokens.json",
      tokens: [
        toToken({ path: "bg-surface", value: "{color.white}" }),
        toToken({ path: "gap", value: "{spacing.4}", type: "number" }),
        // toToken은 type을 생략하면 color로 채우므로 직접 쓴다
        {
          path: ["ring"],
          type: undefined,
          value: "{color.white}",
          extensions: undefined,
        },
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "gap",
        rule: "semantic-color",
        detail: 'Semantic의 $type은 color여야 한다. 지금은 "number"이다',
      },
      {
        file: "Semantic/light.tokens.json",
        path: "ring",
        rule: "semantic-color",
        detail: "Semantic의 $type은 color여야 한다. 지금은 없음이다",
      },
    ]);
  });
});
