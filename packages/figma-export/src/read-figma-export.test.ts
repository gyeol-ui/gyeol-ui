import { describe, expect, it } from "vitest";
import {
  findAliasTarget,
  findComposedColor,
  findShadowReferences,
  findTypographyReferences,
  flattenTokenGroup,
  roundToFourDigits,
} from "./read-figma-export.ts";
import {
  ALIAS_DATA,
  COMPOSED_COLOR,
  toToken,
} from "./__test__/token-fixture.ts";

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

describe(findTypographyReferences.name, () => {
  it("Text Style의 참조인 필드마다 참조 대상의 토큰 경로를 돌려준다. 참조가 아닌 필드와 모르는 필드는 뺀다", () => {
    // given, when
    const references = findTypographyReferences(
      toToken({
        path: "typography.body.md",
        type: "typography",
        value: {
          fontFamily: "{font.family.sans}",
          fontSize: "{font.size.md}",
          lineHeight: 24,
          paragraphSpacing: "{spacing.4}",
        },
      }),
    );

    // then
    expect(references).toEqual({
      fontFamily: "font.family.sans",
      fontSize: "font.size.md",
    });
  });

  it("typography가 아니면 빈 객체다", () => {
    // given, when
    const references = findTypographyReferences(
      toToken({ path: "bg-surface", value: "{color.white}" }),
    );

    // then
    expect(references).toEqual({});
  });
});

describe(findShadowReferences.name, () => {
  it("한 겹 그림자는 겹 하나, 여러 겹 그림자는 겹마다 참조인 필드의 참조 대상을 돌려준다. 참조가 아닌 필드와 모르는 필드는 뺀다", () => {
    // given
    const layer = { color: "{shadow-default}", blur: 2, inset: true };

    // when
    const single = findShadowReferences(
      toToken({ path: "shadow.raised", type: "shadow", value: layer }),
    );
    const multiple = findShadowReferences(
      toToken({
        path: "shadow.modal",
        type: "shadow",
        value: [layer, { offsetY: "{shadow.offset-y.lg}" }],
      }),
    );

    // then
    expect(single).toEqual([{ color: "shadow-default" }]);
    expect(multiple).toEqual([
      { color: "shadow-default" },
      { offsetY: "shadow.offset-y.lg" },
    ]);
  });

  it("shadow가 아니거나 겹이 객체가 아니면 빈 배열이다", () => {
    // given, when
    const references = [
      toToken({ path: "bg-surface", value: "{color.white}" }),
      toToken({ path: "shadow.text", type: "shadow", value: ["0 1px"] }),
    ].map(findShadowReferences);

    // then
    expect(references).toEqual([[], []]);
  });
});

describe(roundToFourDigits.name, () => {
  it("32비트 float 오차를 소수점 4자리에서 반올림해 지운다", () => {
    // given, when
    const rounded = [
      0.980400025844574, 0.8999999761581421, 12.500000476837158, 1,
    ].map(roundToFourDigits);

    // then
    expect(rounded).toEqual([0.9804, 0.9, 12.5, 1]);
  });
});
