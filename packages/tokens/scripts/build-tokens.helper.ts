// build-tokens.ts가 쓰는 순수 변환 함수다. 입력과 출력은 build-tokens.helper.test.ts에서 볼 수 있다.
import { camelCase } from "change-case";
import {
  COLOR_SCHEMES,
  isObject,
  type ColorScheme,
} from "../src/figma/figma-format.helper.ts";

/** 바깥에서 안쪽 순서로 중첩하는 selector 목록. 예: `["@media …", ":root"]` */
export type SelectorChain = readonly string[];

/**
 * Composed Color를 CSS 값으로 쓴다. 참조 대상 변수 `--{variable}`을 불투명도 `opacity`(0–100)만큼 남기고 투명하게 섞는다.
 * 참조 대상 변수를 가리키므로 Color Scheme이 바뀌어 대상의 색이 바뀌면 함께 바뀐다.
 */
export function formatColorMix({
  variable,
  opacity,
}: {
  variable: string;
  opacity: number;
}): string {
  // Figma의 32비트 float 오차(12.500000476837158 같은)를 지운다
  const percent = Number(opacity.toFixed(4));
  return `color-mix(in srgb, var(--${variable}) ${percent}%, transparent)`;
}

const formatIndent = (depth: number): string => "  ".repeat(depth);

/** TS 객체로 쓸 토큰 하나. `path`는 토큰 경로이고 `value`는 쓸 문자열이다 */
export interface TsEntry {
  path: readonly string[];
  value: string;
}

/** 키를 camelCase로 바꾼 토큰 경로를 따라 중첩한 객체. 잎은 쓸 문자열이다 */
type TsTree = Map<string, string | TsTree>;

/** 토큰 목록을 경로대로 중첩한다 */
function toTsTree(entries: readonly TsEntry[]): TsTree {
  const root: TsTree = new Map();
  for (const { path, value } of entries) {
    // 이름 칸(kebab-case)을 camelCase 키로 바꾼다(`bg-surface` → `bgSurface`).
    // 옵션은 Style Dictionary의 name/camel transform과 같게 두어 숫자 앞에 `_`를 넣지 않는다(`gray-900` → `gray900`)
    const keys = path.map((name) =>
      camelCase(name, { mergeAmbiguousCharacters: true }),
    );
    const leafKey = keys.at(-1);
    // 토큰 경로는 비어 있지 않다. 타입을 좁히는 가드다
    if (leafKey === undefined) continue;
    let node = root;
    for (const key of keys.slice(0, -1)) {
      const child = node.get(key);
      const group: TsTree = child instanceof Map ? child : new Map();
      node.set(key, group);
      node = group;
    }
    node.set(leafKey, value);
  }
  return root;
}

/** 식별자나 0 이상의 정수면 따옴표 없이, 아니면 따옴표로 쓴다 */
const formatTsKey = (key: string): string =>
  /^[A-Za-z_$][\w$]*$/.test(key) || /^(0|[1-9]\d*)$/.test(key)
    ? key
    : JSON.stringify(key);

/** 중첩한 객체를 TS 객체 리터럴로 쓴다. `depth`는 닫는 괄호의 들여쓰기 깊이다 */
function formatTsObject({
  tree,
  depth,
}: {
  tree: TsTree;
  depth: number;
}): string {
  const lines = [...tree].map(
    ([key, value]) =>
      `${formatIndent(depth + 1)}${formatTsKey(key)}: ${
        typeof value === "string"
          ? JSON.stringify(value)
          : formatTsObject({ tree: value, depth: depth + 1 })
      },`,
  );
  return `{\n${lines.join("\n")}\n${formatIndent(depth)}}`;
}

/**
 * `@gyeol-ui/tokens`의 TS 소스를 쓴다. 경로의 이름 칸은 camelCase 키가 되고, 그룹은 중첩 객체가 된다.
 * `as const`로 값의 리터럴 타입을 남긴다.
 */
export function formatTsModule({
  tokens,
  values,
}: {
  tokens: readonly TsEntry[];
  values: Record<ColorScheme, readonly TsEntry[]>;
}): string {
  const valuesTree: TsTree = new Map(
    COLOR_SCHEMES.map((colorScheme) => [
      colorScheme,
      toTsTree(values[colorScheme]),
    ]),
  );
  return [
    "/**",
    " * Do not edit directly, this file was auto-generated.",
    " */",
    "",
    "/** CSS 변수 참조. Semantic 색과 spacing, radius를 담는다 */",
    `export const tokens = ${formatTsObject({ tree: toTsTree(tokens), depth: 0 })} as const;`,
    "",
    "/** Color Scheme별 Semantic의 실제 색. CSS 밖(예: 상태바 색을 브리지로 넘길 때)에서 쓴다 */",
    `export const values = ${formatTsObject({ tree: valuesTree, depth: 0 })} as const;`,
    "",
  ].join("\n");
}

/**
 * 들여쓰기 없는 변수 줄을 `selectors` 블록 안에 넣는다.
 * 맨 앞에 CSS color-scheme 줄을 넣고, 줄마다 중첩 깊이만큼 들여 쓰며, css/variables처럼 줄바꿈으로 끝낸다.
 */
export function wrapInColorSchemeBlock({
  colorScheme,
  selectors,
  variables,
}: {
  colorScheme: ColorScheme;
  selectors: SelectorChain;
  variables: string;
}): string {
  const indent = formatIndent(selectors.length);
  const body = [`color-scheme: ${colorScheme};`, ...variables.split("\n")]
    .map((line) => `${indent}${line}`)
    .join("\n");
  const block = selectors.reduceRight(
    (content, selector, depth) =>
      `${formatIndent(depth)}${selector} {\n${content}\n${formatIndent(depth)}}`,
    body,
  );
  return `${block}\n`;
}

/** DTCG 그룹 `group`의 경로 `path`에 토큰(`$value`가 있는 객체)이 있는지. 경로가 없거나 그 자리가 그룹이면 false다 */
export function hasTokenAtPath({
  group,
  path,
}: {
  group: Record<string, unknown>;
  path: readonly string[];
}): boolean {
  let node: unknown = group;
  for (const key of path) {
    if (!isObject(node)) return false;
    node = node[key];
  }
  return isObject(node) && "$value" in node;
}

/** 두 DTCG 그룹을 깊게 합친다. 같은 키가 둘 다 그룹이면 안쪽을 합치고, 아니면 `override`의 것을 쓴다 */
export function mergeTokenGroups({
  base,
  override,
}: {
  base: Record<string, unknown>;
  override: Record<string, unknown>;
}): Record<string, unknown> {
  const merged = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const existing = merged[key];
    merged[key] =
      isObject(existing) && isObject(value) && !("$value" in value)
        ? mergeTokenGroups({ base: existing, override: value })
        : value;
  }
  return merged;
}
