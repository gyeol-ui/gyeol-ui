// 테스트 전용 함수의 입력과 출력이다. 기대값은 손으로 쓴 결과 그대로다.
import { describe, expect, it } from "vitest";
import {
  toColorToken,
  toComposedColor,
  toCrossAlias,
  toSameAlias,
  toSrgbColor,
  toToken,
} from "./token-fixture.ts";

describe(toSrgbColor.name, () => {
  it("components로 srgb 색 객체를 만든다", () => {
    // given, when
    const color = toSrgbColor(1, 0.5, 0);

    // then
    expect(color).toEqual({ colorSpace: "srgb", components: [1, 0.5, 0] });
  });
});

describe(toColorToken.name, () => {
  it("$type이 color인 실제 값 토큰을 만든다", () => {
    // given, when
    const token = toColorToken(1, 1, 1);

    // then
    expect(token).toEqual({
      $type: "color",
      $value: { colorSpace: "srgb", components: [1, 1, 1] },
    });
  });
});

describe(toCrossAlias.name, () => {
  it("$value는 검정이고 참조는 aliasData에 있는 토큰을 만든다", () => {
    // given, when
    const token = toCrossAlias("color/white");

    // then
    expect(token).toEqual({
      $type: "color",
      $value: { colorSpace: "srgb", components: [0, 0, 0] },
      $extensions: {
        "com.figma.aliasData": { targetVariableName: "color/white" },
      },
    });
  });
});

describe(toSameAlias.name, () => {
  it("$value가 참조 문자열인 토큰을 만든다", () => {
    // given, when
    const token = toSameAlias("{bg-surface}");

    // then
    expect(token).toEqual({ $type: "color", $value: "{bg-surface}" });
  });
});

describe(toComposedColor.name, () => {
  it("alpha가 opacity/100인 검정과 composedColor 확장을 가진 토큰을 만든다", () => {
    // given, when
    const token = toComposedColor({
      targetVariableName: "bg-surface",
      opacity: 90,
    });

    // then
    expect(token).toEqual({
      $type: "color",
      $value: { colorSpace: "srgb", components: [0, 0, 0], alpha: 0.9 },
      $extensions: {
        "com.figma.composedColor": {
          colorArg: {
            type: "alias",
            alias: { targetVariableName: "bg-surface" },
          },
          opacityArg: { type: "number", value: 90 },
        },
      },
    });
  });
});

describe(toToken.name, () => {
  it("경로를 .로 나누고, type을 생략하면 color로 채운다", () => {
    // given, when
    const token = toToken({ path: "color.white", value: "{x}" });

    // then
    expect(token).toEqual({
      path: ["color", "white"],
      type: "color",
      value: "{x}",
      extensions: undefined,
    });
  });
});
