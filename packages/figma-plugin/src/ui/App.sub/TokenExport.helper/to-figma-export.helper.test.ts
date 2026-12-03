import { describe, expect, it } from "vitest";
import {
  applyComposedOpacity,
  checkCollections,
  toExportAliasData,
  toExportColor,
  toExportDuration,
  toExportEasing,
  toExportScope,
  toTokenReference,
} from "./to-figma-export.helper.ts";

describe(checkCollections.name, () => {
  it("Primitive(default)와 Semantic(light, dark)만 있으면 문제가 없다", () => {
    // given, when
    const problems = checkCollections([
      { name: "Primitive", modes: [{ name: "default" }] },
      { name: "Semantic", modes: [{ name: "dark" }, { name: "light" }] },
    ]);

    // then
    expect(problems).toEqual([]);
  });

  it("같은 이름의 collection이 두 개 이상이면 문제로 돌려준다", () => {
    // given, when
    const problems = checkCollections([
      { name: "Primitive", modes: [{ name: "default" }] },
      { name: "Semantic", modes: [{ name: "light" }, { name: "dark" }] },
      { name: "Semantic", modes: [{ name: "light" }, { name: "dark" }] },
    ]);

    // then
    expect(problems).toEqual(["Semantic collection이 2개 있다. 하나만 둔다"]);
  });
});

describe(toExportScope.name, () => {
  it("STROKE_COLOR를 STROKE로 바꾼다", () => {
    // given, when
    const scope = toExportScope("STROKE_COLOR");

    // then
    expect(scope).toBe("STROKE");
  });

  it("FONT_WEIGHT를 FONT_STYLE로 바꾼다", () => {
    // given, when
    const scope = toExportScope("FONT_WEIGHT");

    // then
    expect(scope).toBe("FONT_STYLE");
  });

  it("나머지 scope는 그대로 둔다", () => {
    // given, when
    const scope = toExportScope("FRAME_FILL");

    // then
    expect(scope).toBe("FRAME_FILL");
  });
});

describe(toExportColor.name, () => {
  it("RGBA를 components, alpha, 투명도를 뺀 대문자 hex로 바꾼다", () => {
    // given, when
    const color = toExportColor({
      r: 0.9569000005722046,
      g: 0.9569000005722046,
      b: 0.9607999920845032,
      a: 0.5,
    });

    // then
    expect(color).toEqual({
      colorSpace: "srgb",
      components: [0.9569000005722046, 0.9569000005722046, 0.9607999920845032],
      alpha: 0.5,
      hex: "#F4F4F5",
    });
  });

  it("한 자리 16진수 앞에 0을 채운다", () => {
    // given, when
    const color = toExportColor({
      r: 0.03530000150203705,
      g: 0.03530000150203705,
      b: 0.04309999942779541,
      a: 1,
    });

    // then
    expect(color.hex).toBe("#09090B");
  });
});

describe(toExportAliasData.name, () => {
  it("변수와 collection의 key로 라이브러리 id를 만든다", () => {
    // given, when
    const aliasData = toExportAliasData({
      variable: { key: "220d7a7c", name: "color/white" },
      collection: { key: "7cd9f799", name: "Primitive" },
    });

    // then
    expect(aliasData).toEqual({
      targetVariableId: "VariableID:220d7a7c/-1:-1",
      targetVariableName: "color/white",
      targetVariableSetId: "VariableCollectionId:7cd9f799/-1:-1",
      targetVariableSetName: "Primitive",
    });
  });
});

describe(toTokenReference.name, () => {
  it("변수 이름의 /를 .로 바꿔 중괄호로 감싼다", () => {
    // given, when
    const reference = toTokenReference("alpha/90");

    // then
    expect(reference).toBe("{alpha.90}");
  });
});

describe(applyComposedOpacity.name, () => {
  it("투명도 0–100을 alpha에 곱하고 32비트 float로 쓴다", () => {
    // given, when
    const color = applyComposedOpacity({
      color: { r: 1, g: 1, b: 1, a: 1 },
      opacity: 10,
    });

    // then
    expect(color).toEqual({ r: 1, g: 1, b: 1, a: 0.10000000149011612 });
  });
});

describe(toExportDuration.name, () => {
  it("초 단위 32비트 float를 오차 없는 ms로 바꾼다", () => {
    // given, when
    const duration = toExportDuration(0.30000001192092896);

    // then
    expect(duration).toEqual({ value: 300, unit: "ms" });
  });
});

describe(toExportEasing.name, () => {
  it("cubic bezier를 32비트 float 오차를 지운 cubic-bezier()로 쓴다", () => {
    // given, when
    const easing = toExportEasing({
      type: "CUSTOM_CUBIC_BEZIER",
      easingFunctionCubicBezier: {
        x1: 0.20000000298023224,
        y1: 0,
        x2: 0,
        y2: 1,
      },
    });

    // then
    expect(easing).toBe("cubic-bezier(0.2, 0, 0, 1)");
  });

  it("CSS 키워드와 같은 프리셋은 키워드로 쓴다", () => {
    // given, when
    const easing = toExportEasing({ type: "EASE_IN_AND_OUT" });

    // then
    expect(easing).toBe("ease-in-out");
  });

  it("CSS로 옮길 수 없는 spring 프리셋은 undefined다", () => {
    // given, when
    const easing = toExportEasing({ type: "BOUNCY" });

    // then
    expect(easing).toBeUndefined();
  });
});
