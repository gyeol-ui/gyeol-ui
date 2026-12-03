import { camelCase } from "change-case";
import {
  COLOR_SCHEMES,
  findAliasTarget,
  findShadowReferences,
  findTypographyReferences,
  isObject,
  isReference,
  roundToFourDigits,
  TYPOGRAPHY_FIELDS,
  type ColorScheme,
  type ShadowField,
  type Token,
  type TokenCollections,
  type TypographyField,
} from "@gyeol-ui/figma-export";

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
  const percent = roundToFourDigits(opacity);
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
    "/** CSS 변수 참조. Semantic 색, 색이 아닌 Primitive(spacing, radius, border, outline, motion, font, shadow), Text Style의 필드, Effect Style을 담는다 */",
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

/**
 * 검증한 collection을 Style Dictionary가 읽는 DTCG로 바꾼다.
 * collection을 넘는 alias는 참조 문자열로, `number`는 px dimension(`font.weight`만 단위 없는 숫자)으로, `duration`은 `100ms` 문자열로,
 * 글꼴 이름은 폴백 스택을 붙인 `fontFamily`로 바꾸고, 색은 소수점 4자리로 반올림한다. Text Style은 필드마다 토큰 하나로 펼치고({@link expandTypography}),
 * Effect Style은 참조를 이은 `box-shadow` 문자열 하나로 바꾼다({@link toShadowToken}).
 * Composed Color는 `$value`(계산한 색)와 `com.figma.composedColor`를 그대로 두므로, 출력할 때 `findComposedColor`로 읽는다.
 */
export function toStyleDictionaryTokens(
  collections: TokenCollections,
): TokenCollections {
  return {
    primitive: toStyleDictionaryGroup(collections.primitive),
    semantic: {
      light: toStyleDictionaryGroup(collections.semantic.light),
      dark: toStyleDictionaryGroup(collections.semantic.dark),
    },
    style: toStyleDictionaryGroup(collections.style),
  };
}

/**
 * Figma 기본 export의 collection 하나(mode 하나)를 Style Dictionary가 읽는 DTCG 그룹으로 바꾼다.
 * 그룹 구조와 토큰 경로는 그대로이고, 토큰마다 {@link toStyleDictionaryToken}으로 바꾼다. Text Style은 필드를 담은 그룹이 된다.
 * 그룹의 `$`로 시작하는 키(루트의 `$extensions.com.figma.modeName`)는 뺀다.
 */
export function toStyleDictionaryGroup(
  group: Record<string, unknown>,
  { path = [] }: { path?: readonly string[] } = {},
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(group).flatMap(([key, child]) => {
      if (key.startsWith("$") || !isObject(child)) return [];
      const childPath = [...path, key];
      if (!("$value" in child)) {
        return [[key, toStyleDictionaryGroup(child, { path: childPath })]];
      }
      return [
        [
          key,
          child.$type === "typography"
            ? expandTypography(child)
            : child.$type === "shadow"
              ? toShadowToken(child)
              : toStyleDictionaryToken(child, { path: childPath }),
        ],
      ];
    }),
  );
}

/**
 * 기본 export의 토큰 하나를 Style Dictionary가 읽는 DTCG 토큰으로 바꾼다. 다른 속성(`$extensions` 등)은 그대로 둔다.
 * `path`는 토큰 경로이고, 범주에 따라 단위가 달라지는 `number`에만 쓴다.
 * - collection을 넘는 alias(`com.figma.aliasData`): `$value`를 참조 문자열(`{color.gray.950}`)로 바꾼다
 * - `number`: px dimension(`{ value, unit: "px" }`)으로 바꾼다. 굵기(`font.weight`)만 단위 없는 `fontWeight`다
 * - `duration`: `{ value, unit: "ms" }`를 CSS 문자열(`100ms`)로 바꾼다. 검증 규칙(duration-ms)으로 ms만 들어온다. 값은 소수점 4자리로 반올림한다
 * - `string`(글꼴 이름): {@link FONT_FALLBACK_STACK}을 뒤에 붙인 `fontFamily`로 바꾼다
 * - 색 객체(Composed Color의 계산한 색 포함): components와 alpha를 소수점 4자리로 반올림하고 `hex`를 뺀다
 * - 같은 collection 안의 alias(`{bg-surface}`): 그대로 둔다
 */
export function toStyleDictionaryToken(
  token: Record<string, unknown>,
  { path = [] }: { path?: readonly string[] } = {},
): Record<string, unknown> {
  const figmaToken: Token = {
    path,
    type: token.$type,
    value: token.$value,
    extensions: token.$extensions,
  };
  if (isReference(figmaToken.value)) return token;
  const aliasTarget = findAliasTarget(figmaToken);
  if (aliasTarget !== undefined) {
    return { ...token, $value: `{${aliasTarget}}` };
  }
  if (
    figmaToken.type === "number" &&
    path[0] === "font" &&
    path[1] === "weight"
  ) {
    return { ...token, $type: "fontWeight" };
  }
  if (figmaToken.type === "number") {
    return {
      ...token,
      $type: "dimension",
      $value: { value: figmaToken.value, unit: "px" },
    };
  }
  if (figmaToken.type === "duration" && isObject(figmaToken.value)) {
    const { value } = figmaToken.value;
    // 기본 export는 Plugin API의 초(32비트 float)에 1000을 곱해 내므로 색처럼 오차를 지운다
    const ms = typeof value === "number" ? roundToFourDigits(value) : value;
    return { ...token, $value: `${String(ms)}ms` };
  }
  if (figmaToken.type === "string" && typeof figmaToken.value === "string") {
    return {
      ...token,
      $type: "fontFamily",
      $value: formatFontFamily(figmaToken.value),
    };
  }
  if (figmaToken.type === "color" && isObject(figmaToken.value)) {
    return { ...token, $value: roundColor(figmaToken.value) };
  }
  return token;
}

/**
 * Figma 변수의 글꼴 이름 뒤에 폴백 스택을 붙여 CSS `font-family` 값으로 쓴다. 공백이 있는 이름은 큰따옴표로 감싼다.
 * Pretendard를 불러오지 않았거나 늦게 와도 시스템 글꼴로 자연스럽게 보이게 하려는 것이다.
 */
export function formatFontFamily(name: string): string {
  const family = /\s/.test(name) ? JSON.stringify(name) : name;
  return [family, ...FONT_FALLBACK_STACK].join(", ");
}

/** 글꼴 이름 뒤에 붙이는 폴백. 한국어 시스템 글꼴을 generic family 앞에 둔다 */
const FONT_FALLBACK_STACK = [
  "system-ui",
  "-apple-system",
  "BlinkMacSystemFont",
  '"Segoe UI"',
  '"Apple SD Gothic Neo"',
  '"Noto Sans KR"',
  "sans-serif",
];

/**
 * Text Style 하나를 필드마다 토큰 하나로 펼친다. 각 토큰은 그 필드가 가리키던 Primitive를 그대로 참조한다.
 * 예: `typography.body.md`의 `fontSize: "{font.size.md}"` → 토큰 `typography.body.md.font-size` = `{font.size.md}`
 * → CSS `--gyeol-typography-body-md-font-size: var(--gyeol-font-size-md)`.
 * CSS 값 하나(`font` shorthand)로 합치지 않는 것은 Tailwind가 크기, 줄 높이, 자간, 굵기를 각각 다른 변수로 받기 때문이다.
 * 펼친 토큰의 `$extensions`에 원래 필드 이름(`fontSize`)을 적어 두어, 공개 토큰 목록에서 Style 하나로 다시 묶을 수 있게 한다.
 */
export function expandTypography(
  token: Record<string, unknown>,
): Record<string, unknown> {
  const references = findTypographyReferences({
    path: [],
    type: token.$type,
    value: token.$value,
    extensions: token.$extensions,
  });
  return Object.fromEntries(
    TYPOGRAPHY_FIELDS.map((field) => [
      TYPOGRAPHY_FIELD_NAMES[field],
      {
        $type: TYPOGRAPHY_FIELD_TYPES[field],
        $value: `{${references[field]}}`,
        $extensions: { [TYPOGRAPHY_FIELD_EXTENSION]: field },
      },
    ]),
  );
}

/**
 * Effect Style 하나를 CSS `box-shadow` 값 모양의 문자열 토큰으로 바꾼다. 필드마다 가리키던 토큰의 참조를 그대로 두고, 여러 겹은 쉼표로 잇는다.
 * 예: `{ offsetX: "{shadow.offset-x.none}", …, color: "{shadow-default}" }`
 * → `$value` `{shadow.offset-x.none} {shadow.offset-y.sm} {shadow.blur.sm} {shadow.spread.none} {shadow-default}`
 * → CSS `--gyeol-shadow-raised: var(--gyeol-shadow-offset-x-none) … var(--gyeol-shadow-default)`.
 * Text Style과 달리 펼치지 않는 것은 Tailwind가 `--shadow-*` 값 하나를 그대로 `box-shadow`에 쓰기 때문이다.
 * Style Dictionary의 shadow transform은 이미 문자열인 값을 그대로 두므로, 참조만 `var()`로 바뀐다.
 */
export function toShadowToken(
  token: Record<string, unknown>,
): Record<string, unknown> {
  const layers = findShadowReferences({
    path: [],
    type: token.$type,
    value: token.$value,
    extensions: token.$extensions,
  });
  return {
    $type: "shadow",
    $value: layers
      .map((layer) =>
        SHADOW_CSS_ORDER.map((field) => `{${layer[field]}}`).join(" "),
      )
      .join(", "),
  };
}

/** `box-shadow` 값에서 필드가 놓이는 순서. 색은 앞이나 뒤에 둘 수 있고 뒤에 둔다 */
const SHADOW_CSS_ORDER: readonly ShadowField[] = [
  "offsetX",
  "offsetY",
  "blur",
  "spread",
  "color",
];

/** 필드 토큰의 경로 이름. CSS 속성 이름과 같다 */
const TYPOGRAPHY_FIELD_NAMES: Record<TypographyField, string> = {
  fontFamily: "font-family",
  fontSize: "font-size",
  fontWeight: "font-weight",
  lineHeight: "line-height",
  letterSpacing: "letter-spacing",
};

/** 필드 토큰의 `$type`. 참조 대상을 바꾼 타입과 같다(`$type`이 없는 참조는 대상의 타입을 물려받지 못한다) */
const TYPOGRAPHY_FIELD_TYPES: Record<TypographyField, string> = {
  fontFamily: "fontFamily",
  fontSize: "dimension",
  fontWeight: "fontWeight",
  lineHeight: "dimension",
  letterSpacing: "dimension",
};

/** 펼친 필드 토큰에 필드 이름을 적는 `$extensions` 키 */
const TYPOGRAPHY_FIELD_EXTENSION = "gyeol.typographyField";

/** 토큰의 `$extensions`를 보고, Text Style을 펼친 필드 토큰이면 그 필드 이름을 돌려준다. 아니면 undefined다 */
export function findTypographyField(
  extensions: unknown,
): TypographyField | undefined {
  if (!isObject(extensions)) return undefined;
  const field = extensions[TYPOGRAPHY_FIELD_EXTENSION];
  return TYPOGRAPHY_FIELDS.find((candidate) => candidate === field);
}

/**
 * 색 객체의 components와 alpha를 소수점 4자리로 반올림하고 `hex`를 뺀다.
 * Figma는 색을 32비트 float로 저장해 `0.980400025844574`처럼 오차가 남는다. 4자리면 0–255 정수로 바꿀 때 값이 바뀌지 않는다.
 * `hex`는 Style Dictionary가 색 공간 밖의 색에만 쓰는 fallback이고, alpha를 담지 않으므로 뺀다.
 */
function roundColor(color: Record<string, unknown>): Record<string, unknown> {
  const { hex: _hex, components, alpha, ...rest } = color;
  return {
    ...rest,
    components: Array.isArray(components)
      ? components.map(roundIfNumber)
      : components,
    ...(alpha === undefined ? {} : { alpha: roundIfNumber(alpha) }),
  };
}

const roundIfNumber = (value: unknown): unknown =>
  typeof value === "number" ? roundToFourDigits(value) : value;
