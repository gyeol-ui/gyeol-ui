import { describe, expect, it } from "vitest";
import { checkStyleType } from "./check-style-type.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkStyleType.name, () => {
  it("typography 복합 토큰과 shadow 복합 토큰(객체나 객체 배열)은 통과하고, 다른 타입, 객체가 아닌 값, 빈 배열을 알린다", () => {
    // given, when
    const violations = checkStyleType({
      file: "Style/default.tokens.json",
      tokens: [
        toToken({
          path: "typography.body.md",
          type: "typography",
          value: { fontSize: "{font.size.md}" },
        }),
        toToken({ path: "border.thin", type: "border", value: {} }),
        toToken({ path: "typography.body.sm", type: "typography", value: "x" }),
        toToken({ path: "shadow.raised", type: "shadow", value: {} }),
        toToken({ path: "shadow.modal", type: "shadow", value: [{}, {}] }),
        toToken({ path: "shadow.empty", type: "shadow", value: [] }),
        toToken({ path: "shadow.text", type: "shadow", value: ["0 1px"] }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Style/default.tokens.json",
        path: "border.thin",
        rule: "style-type",
        detail:
          'Style은 typography, shadow 복합 토큰(필드를 담은 객체. shadow는 그 배열도 된다)만 둔다. 지금 $type은 "border"이다',
      },
      {
        file: "Style/default.tokens.json",
        path: "typography.body.sm",
        rule: "style-type",
        detail:
          'Style은 typography, shadow 복합 토큰(필드를 담은 객체. shadow는 그 배열도 된다)만 둔다. 지금 $type은 "typography"이다',
      },
      {
        file: "Style/default.tokens.json",
        path: "shadow.empty",
        rule: "style-type",
        detail:
          'Style은 typography, shadow 복합 토큰(필드를 담은 객체. shadow는 그 배열도 된다)만 둔다. 지금 $type은 "shadow"이다',
      },
      {
        file: "Style/default.tokens.json",
        path: "shadow.text",
        rule: "style-type",
        detail:
          'Style은 typography, shadow 복합 토큰(필드를 담은 객체. shadow는 그 배열도 된다)만 둔다. 지금 $type은 "shadow"이다',
      },
    ]);
  });
});
