import { describe, expect, it } from "vitest";
import { toTokenValue } from "./diff-figma-tokens.helper.ts";
import {
  ALIAS_DATA,
  COMPOSED_COLOR,
  toToken,
} from "./__test__/token-fixture.ts";

describe(toTokenValue.name, () => {
  it("실제 색은 components와 alpha를 4자리로 반올림하고 hex와 variableId를 버린다", () => {
    // given, when
    const value = toTokenValue(
      toToken({
        path: "color.gray.50",
        value: {
          colorSpace: "srgb",
          components: [0.980400025844574, 0.980400025844574, 0.980400025844574],
          alpha: 0.8999999761581421,
          hex: "#FAFAFA",
        },
        extensions: { "com.figma.variableId": "VariableID:5:5" },
      }),
    );

    // then
    expect(value).toEqual({
      kind: "color",
      components: [0.9804, 0.9804, 0.9804],
      alpha: 0.9,
    });
  });

  it("alpha가 없는 실제 색은 alpha를 1로 둔다", () => {
    // given, when
    const value = toTokenValue(
      toToken({
        path: "color.white",
        value: { colorSpace: "srgb", components: [1, 1, 1] },
      }),
    );

    // then
    expect(value).toEqual({ kind: "color", components: [1, 1, 1], alpha: 1 });
  });

  it("실제 숫자는 4자리로 반올림한다", () => {
    // given, when
    const value = toTokenValue(
      toToken({ path: "spacing.1", type: "number", value: 1.100000023841858 }),
    );

    // then
    expect(value).toEqual({ kind: "number", value: 1.1 });
  });

  it("collection을 넘는 alias는 계산한 색을 버리고 targetVariableName을 토큰 경로로 둔다", () => {
    // given, when
    const value = toTokenValue(
      toToken({
        path: "bg-surface",
        value: { colorSpace: "srgb", components: [0.0353, 0.0353, 0.0431] },
        extensions: { "com.figma.aliasData": ALIAS_DATA },
      }),
    );

    // then
    expect(value).toEqual({ kind: "alias", target: "color.gray.950" });
  });

  it("같은 collection 안의 alias는 참조 문자열의 중괄호 안을 토큰 경로로 둔다", () => {
    // given, when
    const value = toTokenValue(
      toToken({ path: "ring-offset", value: "{bg-surface}" }),
    );

    // then
    expect(value).toEqual({ kind: "alias", target: "bg-surface" });
  });

  it("Composed Color는 계산한 색을 버리고 참조 대상과 투명도를 둔다", () => {
    // given, when
    const value = toTokenValue(
      toToken({
        path: "alpha.90",
        value: {
          colorSpace: "srgb",
          components: [1, 1, 1],
          alpha: 0.8999999761581421,
        },
        extensions: { "com.figma.composedColor": COMPOSED_COLOR },
      }),
    );

    // then
    expect(value).toEqual({
      kind: "composed-color",
      target: "bg-surface",
      opacity: 90,
    });
  });

  it("색이나 숫자가 아닌 실제 값은 $value를 그대로 둔다", () => {
    // given, when
    const value = toTokenValue(
      toToken({ path: "font.family", type: "string", value: "Pretendard" }),
    );

    // then
    expect(value).toEqual({ kind: "other", value: "Pretendard" });
  });
});
