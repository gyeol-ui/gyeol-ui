/**
 * collection과 mode 구성이 내보낼 수 있는 모양(Primitive의 default, Semantic의 light, dark)인지 검사해 문제를 모두 돌려준다.
 * 다른 collection, 없거나 두 개 이상인 collection, 정해진 것과 다른 mode 목록을 잡는다.
 */
export function checkCollections(
  collections: readonly { name: string; modes: readonly { name: string }[] }[],
): string[] {
  const expectedNames = Object.keys(EXPECTED_MODES);
  const unexpectedCollections = collections
    .filter(({ name }) => !expectedNames.includes(name))
    .map(
      ({ name }) =>
        `${name} collection은 내보내지 않는다. ${expectedNames.join("와 ")}만 둔다`,
    );
  const expectedCollectionProblems = Object.entries(EXPECTED_MODES).flatMap(
    ([name, modes]) => {
      const found = collections.filter((c) => c.name === name);
      const [collection] = found;
      if (collection === undefined) return [`${name} collection이 없다`];
      if (found.length > 1) {
        return [`${name} collection이 ${found.length}개 있다. 하나만 둔다`];
      }
      const actual = collection.modes.map((m) => m.name);
      const matches =
        actual.length === modes.length &&
        modes.every((m) => actual.includes(m));
      return matches
        ? []
        : [
            `${name} collection의 mode는 ${modes.join(", ")}여야 한다. 지금은 ${actual.join(", ")}다`,
          ];
    },
  );
  return [...unexpectedCollections, ...expectedCollectionProblems];
}

/** collection 이름마다 정확히 이 mode들만 둔다. 파일 세 개(`<collection>/<mode>.tokens.json`)가 여기서 나온다 */
const EXPECTED_MODES: Readonly<Record<string, readonly string[]>> = {
  Primitive: ["default"],
  Semantic: ["light", "dark"],
};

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
