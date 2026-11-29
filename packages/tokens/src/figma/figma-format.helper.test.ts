// 헬퍼의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 토큰 모양은 Figma 기본 export(fixtures/figma-export/)에서 필요한 속성만 남겨 옮겼다.
import { describe, expect, it } from "vitest";
import {
  findAliasTarget,
  findComposedColor,
  flattenTokenGroup,
  toStyleDictionaryGroup,
  toStyleDictionaryToken,
} from "./figma-format.helper.ts";
import { toToken } from "./__test__/figma-token.ts";

/** collection을 넘는 alias의 `com.figma.aliasData` */
const ALIAS_DATA = {
  targetVariableId: "VariableID:e39067015e99d7dd82a1a7da3cd1f4554cfcc145/-1:-1",
  targetVariableName: "color/gray/950",
  targetVariableSetId:
    "VariableCollectionId:7cd9f79924365cb6214a0f31ef01d890f7e9c461/-1:-1",
  targetVariableSetName: "Primitive",
};

/** 같은 collection 안의 Semantic을 가리키는 Composed Color의 `com.figma.composedColor` */
const COMPOSED_COLOR = {
  colorArg: { type: "alias", alias: { targetVariableName: "bg-surface" } },
  opacityArg: { type: "number", value: 90 },
};

// 토큰 JSON을 토큰 목록으로 펼친다
describe(flattenTokenGroup.name, () => {
  it("$value가 있는 객체만 토큰으로 펼치고, 루트의 $extensions는 건너뛴다", () => {
    // given, when
    const tokens = flattenTokenGroup({
      group: {
        color: {
          white: { $type: "color", $value: "W" },
          gray: { "900": { $type: "color", $value: "G" } },
        },
        spacing: {
          $type: "number",
          "4": { $value: 16, $extensions: { "com.figma.scopes": ["GAP"] } },
        },
        $extensions: { "com.figma.modeName": "default" },
      },
      path: [],
      inheritedType: undefined,
    });

    // then: 그룹의 $type은 하위 토큰이 물려받는다
    expect(tokens).toEqual([
      {
        path: ["color", "white"],
        type: "color",
        value: "W",
        extensions: undefined,
      },
      {
        path: ["color", "gray", "900"],
        type: "color",
        value: "G",
        extensions: undefined,
      },
      {
        path: ["spacing", "4"],
        type: "number",
        value: 16,
        extensions: { "com.figma.scopes": ["GAP"] },
      },
    ]);
  });
});

// alias가 가리키는 토큰 경로를 찾는다
describe(findAliasTarget.name, () => {
  it("같은 collection 안의 alias는 $value의 참조 문자열에서 찾는다", () => {
    // given, when
    const target = findAliasTarget(
      toToken({ path: "x", value: "{bg-surface}" }),
    );

    // then
    expect(target).toBe("bg-surface");
  });

  it("collection을 넘는 alias는 aliasData의 targetVariableName을 토큰 경로로 바꿔 찾는다", () => {
    // given, when
    const target = findAliasTarget(
      toToken({
        path: "x",
        value: { colorSpace: "srgb", components: [0.0353, 0.0353, 0.0431] },
        extensions: { "com.figma.aliasData": ALIAS_DATA },
      }),
    );

    // then
    expect(target).toBe("color.gray.950");
  });

  it("실제 값이면 undefined다", () => {
    // given, when
    const target = findAliasTarget(
      toToken({
        path: "x",
        value: { colorSpace: "srgb", components: [1, 1, 1] },
      }),
    );

    // then
    expect(target).toBeUndefined();
  });
});

// Composed Color를 찾는다
describe(findComposedColor.name, () => {
  it("colorArg의 대상을 토큰 경로로, opacityArg를 불투명도(0–100)로 꺼낸다", () => {
    // given, when
    const composed = findComposedColor(
      toToken({
        path: "x",
        value: {},
        extensions: {
          "com.figma.composedColor": {
            colorArg: { type: "alias", alias: ALIAS_DATA },
            opacityArg: { type: "number", value: 10 },
          },
        },
      }),
    );

    // then
    expect(composed).toEqual({ target: "color.gray.950", opacity: 10 });
  });

  it("투명도 자리에 변수를 걸었으면 지원하지 않으므로 undefined다", () => {
    // given, when
    const composed = findComposedColor(
      toToken({
        path: "x",
        value: {},
        extensions: {
          "com.figma.composedColor": {
            ...COMPOSED_COLOR,
            opacityArg: {
              type: "alias",
              alias: { targetVariableName: "opacity/50" },
            },
          },
        },
      }),
    );

    // then
    expect(composed).toBeUndefined();
  });

  it("확장이 없으면 undefined다", () => {
    // given, when
    const composed = findComposedColor(
      toToken({ path: "x", value: "{bg-surface}" }),
    );

    // then
    expect(composed).toBeUndefined();
  });
});

// 토큰 하나를 Style Dictionary 입력으로 바꾼다
describe(toStyleDictionaryToken.name, () => {
  it("collection을 넘는 alias는 $value를 참조 문자열로 바꾼다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "color",
      $value: {
        colorSpace: "srgb",
        components: [0.03530000150203705, 0.03530000150203705, 0.0430999994],
        alpha: 1,
        hex: "#09090B",
      },
      $extensions: { "com.figma.aliasData": ALIAS_DATA },
    });

    // then
    expect(token).toEqual({
      $type: "color",
      $value: "{color.gray.950}",
      $extensions: { "com.figma.aliasData": ALIAS_DATA },
    });
  });

  it("number는 px dimension으로 바꾼다", () => {
    // given, when
    const token = toStyleDictionaryToken({ $type: "number", $value: 16 });

    // then
    expect(token).toEqual({
      $type: "dimension",
      $value: { value: 16, unit: "px" },
    });
  });

  it("실제 색은 components와 alpha를 소수점 4자리로 반올림하고 hex를 뺀다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "color",
      $value: {
        colorSpace: "srgb",
        components: [0.980400025844574, 0.980400025844574, 0.9607999920845032],
        alpha: 1,
        hex: "#FAFAFA",
      },
    });

    // then
    expect(token).toEqual({
      $type: "color",
      $value: {
        colorSpace: "srgb",
        components: [0.9804, 0.9804, 0.9608],
        alpha: 1,
      },
    });
  });

  it("Composed Color는 계산한 색을 반올림하고 com.figma.composedColor를 그대로 둔다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "color",
      $value: {
        colorSpace: "srgb",
        components: [1, 1, 1],
        alpha: 0.8999999761581421,
        hex: "#FFFFFF",
      },
      $extensions: { "com.figma.composedColor": COMPOSED_COLOR },
    });

    // then
    expect(token).toEqual({
      $type: "color",
      $value: { colorSpace: "srgb", components: [1, 1, 1], alpha: 0.9 },
      $extensions: { "com.figma.composedColor": COMPOSED_COLOR },
    });
  });

  it("같은 collection 안의 alias는 그대로 둔다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "color",
      $value: "{bg-surface}",
    });

    // then
    expect(token).toEqual({ $type: "color", $value: "{bg-surface}" });
  });
});

// collection 하나를 Style Dictionary 입력으로 바꾼다
describe(toStyleDictionaryGroup.name, () => {
  it("그룹 구조를 지키며 토큰마다 바꾸고, 루트의 $extensions는 뺀다", () => {
    // given, when
    const group = toStyleDictionaryGroup({
      spacing: { "4": { $type: "number", $value: 16 } },
      radius: { md: { $type: "number", $value: 6 } },
      $extensions: { "com.figma.modeName": "default" },
    });

    // then
    expect(group).toEqual({
      spacing: {
        "4": { $type: "dimension", $value: { value: 16, unit: "px" } },
      },
      radius: {
        md: { $type: "dimension", $value: { value: 6, unit: "px" } },
      },
    });
  });
});
