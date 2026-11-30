// 검사 규칙 `semantic-alias`의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 빌드가 실제로 규칙을 어긴 토큰 폴더에서 실패하는지는 scripts/build-tokens.test.ts가 확인한다.
import { describe, expect, it } from "vitest";
import { checkSemanticAlias } from "./check-semantic-alias.ts";
import {
  toComposedColor,
  toCrossAlias,
  toToken,
} from "../__test__/token-fixture.ts";

const WHITE = { colorSpace: "srgb", components: [1, 1, 1] };

describe(checkSemanticAlias.name, () => {
  it("alias도 Composed Color도 아닌 값과, 투명도 자리에 변수를 건 Composed Color를 알린다", () => {
    // given, when
    const violations = checkSemanticAlias({
      file: "Semantic/light.tokens.json",
      tokens: [
        toToken({
          path: "bg-surface",
          value: WHITE,
          extensions: toCrossAlias("color/white").$extensions,
        }),
        toToken({ path: "ring-offset", value: "{bg-surface}" }),
        toToken({
          path: "alpha.90",
          value: { ...WHITE, alpha: 0.9 },
          extensions: toComposedColor({
            targetVariableName: "bg-surface",
            opacity: 90,
          }).$extensions,
        }),
        toToken({ path: "fg-default", value: WHITE }),
        toToken({
          path: "bg-scrim",
          value: { ...WHITE, alpha: 0.5 },
          extensions: {
            "com.figma.composedColor": {
              colorArg: {
                type: "alias",
                alias: { targetVariableName: "color/white" },
              },
              opacityArg: {
                type: "alias",
                alias: { targetVariableName: "opacity/50" },
              },
            },
          },
        }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "fg-default",
        rule: "semantic-alias",
        detail:
          "Semantic은 Primitive나 다른 Semantic을 가리키는 alias나 Composed Color여야 한다",
      },
      {
        file: "Semantic/light.tokens.json",
        path: "bg-scrim",
        rule: "semantic-alias",
        detail:
          "Composed Color는 색 자리에 alias를, 투명도 자리에 숫자를 둔다. 투명도 자리의 변수는 지원하지 않는다",
      },
    ]);
  });
});
