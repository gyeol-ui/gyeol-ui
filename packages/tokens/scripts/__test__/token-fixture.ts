// tokens 빌드 테스트가 쓰는 Figma 기본 export 형식의 토큰 조각이다.
// 같은 helper가 @gyeol-ui/figma-export의 테스트에도 있지만, 패키지는 서로의 소스를 참조하지 않으므로(architecture.md) 따로 둔다.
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
