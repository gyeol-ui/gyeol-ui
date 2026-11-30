import {
  FIGMA_TOKEN_FILES,
  type FigmaTokenFiles,
} from "@gyeol-ui/tokens/figma";
import {
  applyComposedOpacity,
  toExportAliasData,
  toExportColor,
  toExportScope,
  toTokenReference,
} from "./to-figma-export.helper.ts";
import type {
  SnapshotCollection,
  SnapshotVariable,
  VariablesSnapshot,
} from "./variables-snapshot.ts";

/**
 * Plugin API로 읽은 Variables 스냅샷을 Figma 기본 export와 똑같은 파일 세 개(토큰 폴더 기준 경로 → JSON 텍스트)로 바꾼다.
 * 기본 export와 다른 Plugin API의 표기(scope 이름, alias id, 같은 collection 안의 alias)를 맞춘다.
 */
export function toFigmaExport(snapshot: VariablesSnapshot): FigmaTokenFiles {
  const problems = checkCollections(snapshot.collections);
  if (problems.length > 0) throw new UnsupportedVariablesError(problems);

  const index = indexSnapshot(snapshot);
  const primitive = findCollection({ index, name: "Primitive" });
  const semantic = findCollection({ index, name: "Semantic" });
  return {
    [FIGMA_TOKEN_FILES.primitive]: formatModeFile({
      index,
      collection: primitive,
      modeName: "default",
    }),
    [FIGMA_TOKEN_FILES.semantic.light]: formatModeFile({
      index,
      collection: semantic,
      modeName: "light",
    }),
    [FIGMA_TOKEN_FILES.semantic.dark]: formatModeFile({
      index,
      collection: semantic,
      modeName: "dark",
    }),
  };
}

/** 내보낼 수 없는 collection이나 mode가 있을 때 던지는 오류. 문제를 모두 담는다 */
export class UnsupportedVariablesError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(
      [
        `내보낼 수 없는 Variables 구성이 ${problems.length}곳 있다.`,
        ...problems.map((problem) => `  ${problem}`),
      ].join("\n"),
    );
    this.name = "UnsupportedVariablesError";
    this.problems = problems;
  }
}

/** collection 이름마다 정확히 이 mode들만 둔다. 파일 세 개(`<collection>/<mode>.tokens.json`)가 여기서 나온다 */
const EXPECTED_MODES: Readonly<Record<string, readonly string[]>> = {
  Primitive: ["default"],
  Semantic: ["light", "dark"],
};

function checkCollections(
  collections: readonly SnapshotCollection[],
): string[] {
  const expectedNames = Object.keys(EXPECTED_MODES);
  const unexpected = collections
    .filter(({ name }) => !expectedNames.includes(name))
    .map(
      ({ name }) =>
        `${name} collection은 내보내지 않는다. ${expectedNames.join("와 ")}만 둔다`,
    );
  const expected = Object.entries(EXPECTED_MODES).flatMap(([name, modes]) => {
    const found = collections.filter((c) => c.name === name);
    const [collection] = found;
    if (collection === undefined) return [`${name} collection이 없다`];
    if (found.length > 1) {
      return [`${name} collection이 ${found.length}개 있다. 하나만 둔다`];
    }
    const actual = collection.modes.map((m) => m.name);
    const matches =
      actual.length === modes.length && modes.every((m) => actual.includes(m));
    return matches
      ? []
      : [
          `${name} collection의 mode는 ${modes.join(", ")}여야 한다. 지금은 ${actual.join(", ")}다`,
        ];
  });
  return [...unexpected, ...expected];
}

interface SnapshotIndex {
  collections: ReadonlyMap<string, SnapshotCollection>;
  variables: ReadonlyMap<string, SnapshotVariable>;
}

const indexSnapshot = ({
  collections,
  variables,
}: VariablesSnapshot): SnapshotIndex => ({
  collections: new Map(collections.map((c) => [c.id, c])),
  variables: new Map(variables.map((v) => [v.id, v])),
});

function findCollection({
  index,
  name,
}: {
  index: SnapshotIndex;
  name: string;
}): SnapshotCollection {
  const collection = [...index.collections.values()].find(
    (c) => c.name === name,
  );
  if (collection === undefined) {
    throw new Error(`${name} collection이 없다`);
  }
  return collection;
}

/** collection의 mode 하나를 기본 export 파일 하나(JSON 텍스트)로 쓴다. 기본 export처럼 들여쓰기 2칸이고 끝에 줄바꿈이 없다 */
function formatModeFile({
  index,
  collection,
  modeName,
}: {
  index: SnapshotIndex;
  collection: SnapshotCollection;
  modeName: string;
}): string {
  const mode = collection.modes.find((m) => m.name === modeName);
  if (mode === undefined) {
    throw new Error(`${collection.name} collection에 ${modeName} mode가 없다`);
  }
  const group: Record<string, unknown> = {};
  for (const id of collection.variableIds) {
    const variable = findVariable({ index, id });
    setAtPath({
      group,
      path: variable.name.split("/"),
      value: toExportToken({ index, variable, modeId: mode.modeId }),
    });
  }
  group["$extensions"] = { "com.figma.modeName": modeName };
  return JSON.stringify(group, null, 2);
}

function findVariable({
  index,
  id,
}: {
  index: SnapshotIndex;
  id: string;
}): SnapshotVariable {
  const variable = index.variables.get(id);
  if (variable === undefined) {
    throw new Error(`변수 ${id}가 이 파일의 로컬 변수에 없다`);
  }
  return variable;
}

function setAtPath({
  group,
  path,
  value,
}: {
  group: Record<string, unknown>;
  path: readonly string[];
  value: unknown;
}): void {
  const [head, ...rest] = path;
  if (head === undefined) return;
  if (rest.length === 0) {
    group[head] = value;
    return;
  }
  const existing = group[head];
  const child: Record<string, unknown> = isGroup(existing) ? existing : {};
  group[head] = child;
  setAtPath({ group: child, path: rest, value });
}

const isGroup = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** 변수 하나의 mode 하나를 기본 export의 토큰 객체로 바꾼다 */
function toExportToken({
  index,
  variable,
  modeId,
}: {
  index: SnapshotIndex;
  variable: SnapshotVariable;
  modeId: string;
}): Record<string, unknown> {
  const value = readModeValue({ variable, modeId });
  const extensions: Record<string, unknown> = {
    "com.figma.variableId": variable.id,
  };
  if (variable.scopes.length > 0) {
    extensions["com.figma.scopes"] = variable.scopes.map(toExportScope);
  }
  const token = (exportValue: unknown) => ({
    $type: toExportType(variable),
    $value: exportValue,
    $extensions: extensions,
  });

  if (isAlias(value)) {
    const target = findVariable({ index, id: value.id });
    // 같은 collection 안의 alias는 참조 문자열만 쓴다
    if (target.variableCollectionId === variable.variableCollectionId) {
      return token(toTokenReference(target.name));
    }
    extensions["com.figma.aliasData"] = toAliasData({ index, target });
    return token(toExportValue(resolveValue({ index, variable, modeId })));
  }

  if (isComposedColor(value)) {
    if (!isAlias(value.color) || isAlias(value.opacity)) {
      throw new Error(
        `${variable.name}: 투명도에 변수를 건 Composed Color는 내보내지 않는다`,
      );
    }
    const target = findVariable({ index, id: value.color.id });
    extensions["com.figma.composedColor"] = {
      colorArg: {
        type: "alias",
        // 같은 collection 안의 대상은 이름만 쓴다
        alias:
          target.variableCollectionId === variable.variableCollectionId
            ? { targetVariableName: target.name }
            : toAliasData({ index, target }),
      },
      opacityArg: { type: "number", value: value.opacity },
    };
    return token(toExportValue(resolveValue({ index, variable, modeId })));
  }

  return token(toExportValue(resolveValue({ index, variable, modeId })));
}

const toAliasData = ({
  index,
  target,
}: {
  index: SnapshotIndex;
  target: SnapshotVariable;
}) => {
  const collection = index.collections.get(target.variableCollectionId);
  if (collection === undefined) {
    throw new Error(`${target.name}의 collection이 이 파일에 없다`);
  }
  return toExportAliasData({ variable: target, collection });
};

function toExportType(variable: SnapshotVariable): "color" | "number" {
  switch (variable.resolvedType) {
    case "COLOR":
      return "color";
    case "FLOAT":
      return "number";
    default:
      throw new Error(
        `${variable.name}: ${variable.resolvedType} 변수는 내보내지 않는다. 색과 숫자만 쓴다`,
      );
  }
}

const toExportValue = (value: RGBA | number) =>
  typeof value === "number" ? value : toExportColor(value);

/**
 * 변수의 mode 하나를 실제 값(색이나 숫자)으로 푼다. alias와 Composed Color를 따라간다.
 * 다른 collection의 변수는 그 collection의 기본 mode로 푼다.
 */
function resolveValue({
  index,
  variable,
  modeId,
  visited = new Set(),
}: {
  index: SnapshotIndex;
  variable: SnapshotVariable;
  modeId: string;
  visited?: Set<string>;
}): RGBA | number {
  if (visited.has(variable.id)) {
    throw new Error(`${variable.name}: alias가 순환한다`);
  }
  visited.add(variable.id);
  const value = readModeValue({ variable, modeId });
  const follow = (alias: VariableAlias) => {
    const target = findVariable({ index, id: alias.id });
    const targetModeId =
      target.variableCollectionId === variable.variableCollectionId
        ? modeId
        : (index.collections.get(target.variableCollectionId)?.defaultModeId ??
          "");
    return resolveValue({
      index,
      variable: target,
      modeId: targetModeId,
      visited,
    });
  };

  if (isAlias(value)) return follow(value);
  if (isComposedColor(value)) {
    const color = isAlias(value.color) ? follow(value.color) : value.color;
    if (typeof color === "number" || isAlias(value.opacity)) {
      throw new Error(`${variable.name}: Composed Color를 풀 수 없다`);
    }
    return applyComposedOpacity({
      color: toRgba(color),
      opacity: value.opacity,
    });
  }
  if (typeof value === "number") return value;
  if (isColor(value)) return toRgba(value);
  throw new Error(`${variable.name}: 색이나 숫자가 아닌 값은 내보내지 않는다`);
}

function readModeValue({
  variable,
  modeId,
}: {
  variable: SnapshotVariable;
  modeId: string;
}): VariableValue {
  const value = variable.valuesByMode[modeId];
  if (value === undefined) {
    throw new Error(`${variable.name}: mode ${modeId}의 값이 없다`);
  }
  return value;
}

const isAlias = (value: unknown): value is VariableAlias =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  value.type === "VARIABLE_ALIAS";

const isComposedColor = (value: unknown): value is VariableComposedColor =>
  typeof value === "object" &&
  value !== null &&
  "color" in value &&
  "opacity" in value;

const isColor = (value: unknown): value is RGB | RGBA =>
  typeof value === "object" &&
  value !== null &&
  "r" in value &&
  "g" in value &&
  "b" in value;

const toRgba = (color: RGB | RGBA): RGBA => ({ a: 1, ...color });
