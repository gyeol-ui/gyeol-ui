// 검사 규칙 `reference-exists`의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 빌드가 실제로 규칙을 어긴 토큰 폴더에서 실패하는지는 scripts/build-tokens.test.ts가 확인한다.
import { describe, expect, it } from "vitest";
import { checkReferenceExists } from "./check-reference-exists.ts";
import {
  toComposedColor,
  toCrossAlias,
  toToken,
} from "../__test__/token-fixture.ts";

const WHITE = { colorSpace: "srgb", components: [1, 1, 1] };

describe(checkReferenceExists.name, () => {
  it("alias와 Composed Color의 대상 중 targets에 없는 것을 알린다", () => {
    // given, when
    const violations = checkReferenceExists({
      tokenFile: {
        file: "Semantic/light.tokens.json",
        tokens: [
          toToken({
            path: "bg-surface",
            value: WHITE,
            extensions: toCrossAlias("color/white").$extensions,
          }),
          toToken({
            path: "fg-default",
            value: WHITE,
            extensions: toCrossAlias("color/gray/500").$extensions,
          }),
          toToken({ path: "ring-offset", value: "{bg-missing}" }),
          toToken({
            path: "alpha.90",
            value: { ...WHITE, alpha: 0.9 },
            extensions: toComposedColor({
              targetVariableName: "bg-missing",
              opacity: 90,
            }).$extensions,
          }),
        ],
      },
      targets: new Set([
        "color.white",
        "bg-surface",
        "fg-default",
        "ring-offset",
        "alpha.90",
      ]),
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "fg-default",
        rule: "reference-exists",
        detail: "참조 대상 토큰이 없다: color.gray.500",
      },
      {
        file: "Semantic/light.tokens.json",
        path: "ring-offset",
        rule: "reference-exists",
        detail: "참조 대상 토큰이 없다: bg-missing",
      },
      {
        file: "Semantic/light.tokens.json",
        path: "alpha.90",
        rule: "reference-exists",
        detail: "참조 대상 토큰이 없다: bg-missing",
      },
    ]);
  });
});
