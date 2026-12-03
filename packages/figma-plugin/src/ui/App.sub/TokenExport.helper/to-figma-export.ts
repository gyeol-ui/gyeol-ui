import {
  FIGMA_TOKEN_FILES,
  type FigmaTokenFiles,
} from "@gyeol-ui/figma-export";
import {
  applyComposedOpacity,
  checkCollections,
  toExportAliasData,
  toExportColor,
  toExportDuration,
  toExportEasing,
  toExportScope,
} from "./to-figma-export.helper.ts";
import type {
  SnapshotCollection,
  SnapshotVariable,
  VariablesSnapshot,
} from "../../../@shared/variables-snapshot.type.ts";
import type { TokenSourceSnapshot } from "../../../@shared/styles-snapshot.type.ts";
import { toStyleFile } from "./to-style-file.ts";
import { addTokenToGroup } from "./@shared/add-token-to-group.ts";
import { toTokenReference } from "./@shared/to-token-reference.ts";

/**
 * Plugin API로 읽은 Variables와 Style 스냅샷을 토큰 파일 네 개(토큰 폴더 기준 경로 → JSON 텍스트)로 바꾼다.
 * - Variables는 Figma 기본 export와 똑같은 파일 세 개로 쓴다. 기본 export와 다른 Plugin API의 표기(scope 이름, alias id, 같은 collection 안의 alias)를 맞춘다
 * - Text Style과 Effect Style은 기본 export에 없으므로 DTCG 복합 토큰으로 Style 파일에 쓴다(ADR-0012). 내보낼 수 없는 Style이 있으면 `UnsupportedStylesError`를 던진다
 */
export function toFigmaExport(snapshot: TokenSourceSnapshot): FigmaTokenFiles {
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
    [FIGMA_TOKEN_FILES.style]: toStyleFile(snapshot),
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
    addTokenToGroup({
      group,
      path: variable.name.split("/"),
      token: toExportToken({ index, variable, modeId: mode.modeId }),
    });
  }
  const file = sortTokensBeforeSubgroups(group);
  file["$extensions"] = { "com.figma.modeName": modeName };
  return JSON.stringify(file, null, 2);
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
  const value = getModeValue({ variable, modeId });
  const extensions: Record<string, unknown> = {
    "com.figma.variableId": variable.id,
  };
  if (variable.scopes.length > 0) {
    extensions["com.figma.scopes"] = variable.scopes.map(toExportScope);
  }
  // 기본 export는 string에만 타입 확장을 더 붙인다(#146)
  if (variable.resolvedType === "STRING") {
    extensions["com.figma.type"] = "string";
  }
  const toToken = (exportValue: unknown) => ({
    $type: toExportType(variable),
    $value: exportValue,
    $extensions: extensions,
  });

  if (isAlias(value)) {
    const target = findVariable({ index, id: value.id });
    // 같은 collection 안의 alias는 참조 문자열만 쓴다
    if (isSameCollection({ variable, target })) {
      return toToken(toTokenReference(target.name));
    }
    extensions["com.figma.aliasData"] = toAliasData({ index, target });
  } else if (isComposedColor(value)) {
    if (isAlias(value.opacity)) {
      throw new Error(
        `${variable.name}: 투명도에 변수를 건 Composed Color는 내보내지 않는다`,
      );
    }
    if (!isAlias(value.color)) {
      throw new Error(
        `${variable.name}: Composed Color의 색은 다른 색 변수를 가리켜야 한다`,
      );
    }
    const target = findVariable({ index, id: value.color.id });
    extensions["com.figma.composedColor"] = {
      colorArg: {
        type: "alias",
        // 같은 collection 안의 대상은 이름만 쓴다
        alias: isSameCollection({ variable, target })
          ? { targetVariableName: target.name }
          : toAliasData({ index, target }),
      },
      opacityArg: { type: "number", value: value.opacity },
    };
  }
  return toToken(
    toExportValue({
      variable,
      value: resolveValue({ index, variable, modeId }),
    }),
  );
}

const isSameCollection = ({
  variable,
  target,
}: {
  variable: SnapshotVariable;
  target: SnapshotVariable;
}): boolean => variable.variableCollectionId === target.variableCollectionId;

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

/** 변수 타입 → 기본 export의 `$type`. BOOLEAN은 쓰지 않는다 */
function toExportType(variable: SnapshotVariable): string {
  const type = EXPORT_TYPES[variable.resolvedType];
  if (type === undefined) {
    throw new Error(
      `${variable.name}: ${variable.resolvedType} 변수는 내보내지 않는다. ${Object.keys(EXPORT_TYPES).join(", ")}만 쓴다`,
    );
  }
  return type;
}

const EXPORT_TYPES: Partial<Record<VariableResolvedDataType, string>> = {
  COLOR: "color",
  FLOAT: "number",
  STRING: "string",
  TIMING: "duration",
  EASING: "easing",
};

/** 푼 값을 변수 타입에 맞는 기본 export의 `$value`로 바꾼다. 값이 타입과 맞지 않으면 던진다 */
function toExportValue({
  variable,
  value,
}: {
  variable: SnapshotVariable;
  value: ResolvedValue;
}): unknown {
  const mismatch = () =>
    new Error(
      `${variable.name}: ${variable.resolvedType} 변수의 값이 ${JSON.stringify(value)}다`,
    );
  switch (variable.resolvedType) {
    case "COLOR":
      if (!isColor(value)) throw mismatch();
      return toExportColor(toRgba(value));
    case "FLOAT":
      if (typeof value !== "number") throw mismatch();
      return value;
    case "STRING":
      if (typeof value !== "string") throw mismatch();
      return value;
    case "TIMING":
      if (typeof value !== "number") throw mismatch();
      return toExportDuration(value);
    case "EASING": {
      if (!isEasing(value)) throw mismatch();
      const easing = toExportEasing(value);
      if (easing === undefined) {
        throw new Error(
          `${variable.name}: ${value.type} easing은 CSS로 옮길 수 없어 내보내지 않는다. cubic bezier나 LINEAR, EASE_IN, EASE_OUT, EASE_IN_AND_OUT을 쓴다`,
        );
      }
      return easing;
    }
    default:
      throw mismatch();
  }
}

/** alias와 Composed Color를 따라가 푼 값 */
type ResolvedValue = RGBA | number | string | MotionEasing;

/**
 * 변수의 mode 하나를 실제 값(색, 숫자, 문자열, easing)으로 푼다. alias와 Composed Color를 따라간다.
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
}): ResolvedValue {
  if (visited.has(variable.id)) {
    throw new Error(`${variable.name}: alias가 순환한다`);
  }
  visited.add(variable.id);
  const value = getModeValue({ variable, modeId });
  const follow = (alias: VariableAlias) => {
    const target = findVariable({ index, id: alias.id });
    const targetModeId = isSameCollection({ variable, target })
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
    if (!isColor(color) || isAlias(value.opacity)) {
      throw new Error(`${variable.name}: Composed Color를 풀 수 없다`);
    }
    return applyComposedOpacity({
      color: toRgba(color),
      opacity: value.opacity,
    });
  }
  if (typeof value === "number" || typeof value === "string") return value;
  if (isColor(value)) return toRgba(value);
  if (isEasing(value)) return value;
  throw new Error(
    `${variable.name}: 색, 숫자, 문자열, easing이 아닌 값은 내보내지 않는다`,
  );
}

function getModeValue({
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

const isEasing = (value: unknown): value is MotionEasing =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  value.type !== "VARIABLE_ALIAS";

const toRgba = (color: RGB | RGBA): RGBA => ({ a: 1, ...color });

/**
 * 그룹마다 토큰을 하위 그룹보다 앞에 둔 새 그룹을 만든다. 토큰끼리, 하위 그룹끼리는 원래 순서를 지킨다.
 * Figma 기본 export는 변수 순서가 그룹 `alpha` 다음에 `outline-focus`여도 `outline-focus`를 먼저 쓴다(2026-12 fixture, #190).
 * @example
 * sortTokensBeforeSubgroups({ alpha: { "90": { $type: "color", … } }, "outline-focus": { $type: "color", … } })
 * // { "outline-focus": { $type: "color", … }, alpha: { "90": { $type: "color", … } } }
 */
function sortTokensBeforeSubgroups(
  group: Record<string, unknown>,
): Record<string, unknown> {
  const entries = Object.entries(group);
  return Object.fromEntries([
    ...entries.filter(([, value]) => isExportToken(value)),
    ...entries.flatMap(([key, value]) =>
      isTokenGroup(value) ? [[key, sortTokensBeforeSubgroups(value)]] : [],
    ),
  ]);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isExportToken = (
  value: unknown,
): value is Record<string, unknown> & { $type: unknown } =>
  isRecord(value) && "$type" in value;

const isTokenGroup = (value: unknown): value is Record<string, unknown> =>
  isRecord(value) && !isExportToken(value);
