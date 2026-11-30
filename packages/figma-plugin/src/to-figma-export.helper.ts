/** Figma 기본 export의 색 값(DTCG `color`) */
export interface ExportColor {
  colorSpace: "srgb";
  components: [number, number, number];
  alpha: number;
  hex: string;
}

/** 기본 export가 다른 collection의 변수를 가리킬 때 쓰는 참조 정보 */
export interface ExportAliasData {
  targetVariableId: string;
  targetVariableName: string;
  targetVariableSetId: string;
  targetVariableSetName: string;
}

/**
 * Plugin API의 scope 이름을 기본 export의 이름으로 바꾼다. 둘이 다른 것은 `STROKE_COLOR`(export는 `STROKE`)뿐이다.
 * 2026-11 fixture에서 확인한 차이만 바꾸고, 나머지는 그대로 둔다.
 */
export const toExportScope = (scope: VariableScope): string =>
  scope === "STROKE_COLOR" ? "STROKE" : scope;

/**
 * Plugin API의 색(0–1 실수)을 기본 export의 색 값으로 바꾼다.
 * `hex`는 투명도를 빼고 RGB만 대문자 여섯 자리로 쓴다.
 */
export const toExportColor = ({ r, g, b, a }: RGBA): ExportColor => ({
  colorSpace: "srgb",
  components: [r, g, b],
  alpha: a,
  hex: `#${[r, g, b]
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`,
});

/**
 * 가리키는 변수와 그 collection을 기본 export의 참조 정보로 바꾼다.
 * 기본 export는 id를 Plugin API의 id(`VariableID:5:3`)가 아니라 key로 만든 라이브러리 id(`VariableID:<key>/-1:-1`)로 쓴다.
 */
export const toExportAliasData = ({
  variable,
  collection,
}: {
  variable: { key: string; name: string };
  collection: { key: string; name: string };
}): ExportAliasData => ({
  targetVariableId: `VariableID:${variable.key}/-1:-1`,
  targetVariableName: variable.name,
  targetVariableSetId: `VariableCollectionId:${collection.key}/-1:-1`,
  targetVariableSetName: collection.name,
});

/** 변수 이름(`/`로 잇는다)을 같은 collection 안의 DTCG 참조 문자열로 바꾼다 */
export const toTokenReference = (variableName: string): string =>
  `{${variableName.split("/").join(".")}}`;

/**
 * 색에 Composed Color의 투명도(0–100)를 곱한다. 기본 export처럼 투명도를 32비트 float로 쓴다.
 */
export const applyComposedOpacity = ({
  color,
  opacity,
}: {
  color: RGBA;
  opacity: number;
}): RGBA => ({ ...color, a: Math.fround((color.a * opacity) / 100) });
