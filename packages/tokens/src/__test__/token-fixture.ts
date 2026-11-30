// 테스트에서 Figma 기본 export 모양의 토큰을 만드는 함수다. 배포하지 않는다.
// 모양은 fixtures/figma-export/의 기본 export에서 검사에 필요한 속성만 남긴 것이다.
import type { Token } from "../read-figma-export.ts";

/**
 * srgb 색 객체를 만든다.
 * @example toSrgbColor(1, 1, 1) // { colorSpace: "srgb", components: [1, 1, 1] }
 */
export const toSrgbColor = (
  ...components: number[]
): { colorSpace: string; components: number[] } => ({
  colorSpace: "srgb",
  components,
});

/**
 * 실제 값을 가진 색 토큰을 만든다. 기본 export는 토큰마다 `$type`을 붙인다.
 * @example toColorToken(1, 1, 1) // { $type: "color", $value: { colorSpace: "srgb", components: [1, 1, 1] } }
 */
export const toColorToken = (
  ...components: number[]
): { $type: string; $value: ReturnType<typeof toSrgbColor> } => ({
  $type: "color",
  $value: toSrgbColor(...components),
});

/**
 * collection을 넘는 alias 토큰을 만든다. `$value`는 계산한 색(여기서는 검정)이고 참조는 `com.figma.aliasData`에만 있다.
 * @example
 * toCrossAlias("color/white")
 * // { $type: "color", $value: { colorSpace: "srgb", components: [0, 0, 0] },
 * //   $extensions: { "com.figma.aliasData": { targetVariableName: "color/white" } } }
 */
export const toCrossAlias = (
  targetVariableName: string,
): {
  $type: string;
  $value: ReturnType<typeof toSrgbColor>;
  $extensions: Record<string, unknown>;
} => ({
  $type: "color",
  $value: toSrgbColor(0, 0, 0),
  $extensions: { "com.figma.aliasData": { targetVariableName } },
});

/**
 * 같은 collection 안의 alias 토큰을 만든다.
 * @example toSameAlias("{bg-surface}") // { $type: "color", $value: "{bg-surface}" }
 */
export const toSameAlias = (
  reference: string,
): { $type: string; $value: string } => ({
  $type: "color",
  $value: reference,
});

/**
 * Composed Color 토큰을 만든다. `$value`는 계산한 색(검정에 opacity/100의 alpha)이고,
 * 참조 대상과 투명도(0–100)는 `com.figma.composedColor`에 있다.
 * @example
 * toComposedColor({ targetVariableName: "bg-surface", opacity: 90 })
 * // { $type: "color", $value: { colorSpace: "srgb", components: [0, 0, 0], alpha: 0.9 },
 * //   $extensions: { "com.figma.composedColor": {
 * //     colorArg: { type: "alias", alias: { targetVariableName: "bg-surface" } },
 * //     opacityArg: { type: "number", value: 90 } } } }
 */
export const toComposedColor = ({
  targetVariableName,
  opacity,
}: {
  targetVariableName: string;
  opacity: number;
}): {
  $type: string;
  $value: ReturnType<typeof toSrgbColor> & { alpha: number };
  $extensions: { "com.figma.composedColor": Record<string, unknown> };
} => ({
  $type: "color",
  $value: { ...toSrgbColor(0, 0, 0), alpha: opacity / 100 },
  $extensions: {
    "com.figma.composedColor": {
      colorArg: { type: "alias", alias: { targetVariableName } },
      opacityArg: { type: "number", value: opacity },
    },
  },
});

/**
 * 검사 함수에 넘길 Token을 만든다. 경로는 `.`로 이은 문자열로 받고, `type`을 생략하면 color다.
 * @example
 * toToken({ path: "color.white", value: "{x}" })
 * // { path: ["color", "white"], type: "color", value: "{x}", extensions: undefined }
 */
export const toToken = ({
  path,
  value,
  type = "color",
  extensions,
}: {
  path: string;
  value: unknown;
  type?: unknown;
  extensions?: unknown;
}): Token => ({ path: path.split("."), type, value, extensions });

/** collection을 넘는 alias의 `com.figma.aliasData` */
export const ALIAS_DATA: Record<string, string> = {
  targetVariableId: "VariableID:e39067015e99d7dd82a1a7da3cd1f4554cfcc145/-1:-1",
  targetVariableName: "color/gray/950",
  targetVariableSetId:
    "VariableCollectionId:7cd9f79924365cb6214a0f31ef01d890f7e9c461/-1:-1",
  targetVariableSetName: "Primitive",
};

/** 같은 collection 안의 Semantic을 가리키는 Composed Color의 `com.figma.composedColor` */
export const COMPOSED_COLOR: Record<string, unknown> = {
  colorArg: { type: "alias", alias: { targetVariableName: "bg-surface" } },
  opacityArg: { type: "number", value: 90 },
};
