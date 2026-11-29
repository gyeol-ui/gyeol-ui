// Figma 기본 DTCG export의 토큰을 읽고 Style Dictionary 입력으로 바꾸는 순수 함수다. Node API를 쓰지 않는다.
// 입력과 출력은 figma-format.helper.test.ts에서 볼 수 있다.

export const COLOR_SCHEMES = ["light", "dark"] as const;

export type ColorScheme = (typeof COLOR_SCHEMES)[number];

/** JSON에서 읽은 토큰 하나 */
export interface Token {
  path: readonly string[];
  /** 자신이나 가장 가까운 조상 그룹에 선언된 `$type` */
  type: unknown;
  value: unknown;
  extensions: unknown;
}

/**
 * Composed Color. 다른 색 토큰을 가리키면서 투명도를 따로 건 색이다.
 * 기본 export는 `$value`에 Figma가 계산한 색을, `com.figma.composedColor`에 참조 대상과 투명도를 적는다.
 */
export interface ComposedColor {
  /** 참조 대상의 토큰 경로. 예: `bg-surface`, `color.white` */
  target: string;
  /** 불투명도(0–100) */
  opacity: number;
}

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * DTCG 그룹을 따라 내려가며 토큰을 한 줄 목록으로 펼친다. `$value`가 있는 객체가 토큰이고, 없는 객체는 그룹이다.
 * `$`로 시작하는 키(루트의 `$extensions` 등)는 속성이라 건너뛴다. 그룹의 `$type`은 하위 토큰이 물려받는다.
 */
export function flattenTokenGroup({
  group,
  path,
  inheritedType,
}: {
  group: Record<string, unknown>;
  path: readonly string[];
  inheritedType: unknown;
}): Token[] {
  const type = group.$type ?? inheritedType;
  return Object.entries(group).flatMap(([key, child]) => {
    if (key.startsWith("$") || !isObject(child)) return [];
    const childPath = [...path, key];
    if ("$value" in child) {
      return [
        {
          path: childPath,
          type: child.$type ?? type,
          value: child.$value,
          extensions: child.$extensions,
        },
      ];
    }
    return flattenTokenGroup({
      group: child,
      path: childPath,
      inheritedType: type,
    });
  });
}

/** 토큰 경로를 `.`로 잇는다. 참조 문자열의 중괄호 안과 같은 모양이다. 예: `color.gray.900` */
export const joinTokenPath = (token: Token): string => token.path.join(".");

/** DTCG 참조 문자열(`{bg-surface}`)인지. 기본 export는 같은 collection 안의 alias를 이렇게 적는다 */
export const isReference = (value: unknown): value is string =>
  typeof value === "string" && /^\{[^{}]+\}$/.test(value);

/** Figma 변수 이름(`/`로 이은 경로)을 토큰 경로(`.`로 이은 경로)로 바꾼다. 예: `color/gray/950` → `color.gray.950` */
export const toTokenPath = (variableName: string): string =>
  variableName.split("/").join(".");

/** `$extensions`에서 `com.figma.<key>` 확장을 꺼낸다. 없으면 undefined다 */
const readFigmaExtension = ({
  extensions,
  key,
}: {
  extensions: unknown;
  key: "aliasData" | "composedColor";
}): unknown =>
  isObject(extensions) ? extensions[`com.figma.${key}`] : undefined;

/** `com.figma.aliasData`(collection을 넘는 alias)가 있는지. 모양은 보지 않는다 */
export const hasAliasData = (token: Token): boolean =>
  readFigmaExtension({ extensions: token.extensions, key: "aliasData" }) !==
  undefined;

/** `com.figma.composedColor`(Composed Color)가 있는지. 모양은 보지 않는다 */
export const hasComposedColor = (token: Token): boolean =>
  readFigmaExtension({ extensions: token.extensions, key: "composedColor" }) !==
  undefined;

/** alias 정보(`aliasData`, `colorArg.alias`)의 `targetVariableName`을 토큰 경로로 꺼낸다 */
const findAliasName = (alias: unknown): string | undefined =>
  isObject(alias) && typeof alias.targetVariableName === "string"
    ? toTokenPath(alias.targetVariableName)
    : undefined;

/**
 * alias가 가리키는 토큰 경로를 찾는다. alias가 아니면 undefined다.
 * - 같은 collection 안의 alias: `$value`가 참조 문자열(`{bg-surface}`)이다
 * - collection을 넘는 alias: `$value`는 계산한 색이고, 참조는 `com.figma.aliasData`의 `targetVariableName`에만 있다
 */
export function findAliasTarget(token: Token): string | undefined {
  if (isReference(token.value)) return token.value.slice(1, -1);
  return findAliasName(
    readFigmaExtension({ extensions: token.extensions, key: "aliasData" }),
  );
}

/**
 * Composed Color를 찾는다. 확장이 없거나, `colorArg`가 alias가 아니거나, `opacityArg`가 숫자가 아니면 undefined다.
 * 투명도 자리에 변수를 건 Composed Color(`opacityArg.type`이 `alias`)는 지원하지 않으므로 undefined다.
 */
export function findComposedColor(token: Token): ComposedColor | undefined {
  const composed = readFigmaExtension({
    extensions: token.extensions,
    key: "composedColor",
  });
  if (!isObject(composed)) return undefined;
  const { colorArg, opacityArg } = composed;
  const target =
    isObject(colorArg) && colorArg.type === "alias"
      ? findAliasName(colorArg.alias)
      : undefined;
  const opacity =
    isObject(opacityArg) &&
    opacityArg.type === "number" &&
    typeof opacityArg.value === "number"
      ? opacityArg.value
      : undefined;
  if (target === undefined || opacity === undefined) return undefined;
  return { target, opacity };
}

/** 토큰이 가리키는 토큰 경로. alias의 대상과 Composed Color의 대상이다 */
export const findReferences = (token: Token): string[] =>
  [findAliasTarget(token), findComposedColor(token)?.target].filter(
    (path) => path !== undefined,
  );

/**
 * Figma 기본 export의 collection 하나(mode 하나)를 Style Dictionary가 읽는 DTCG 그룹으로 바꾼다.
 * 그룹 구조와 토큰 경로는 그대로이고, 토큰마다 {@link toStyleDictionaryToken}으로 바꾼다.
 * 그룹의 `$`로 시작하는 키(루트의 `$extensions.com.figma.modeName`)는 뺀다.
 */
export function toStyleDictionaryGroup(
  group: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(group).flatMap(([key, child]) => {
      if (key.startsWith("$") || !isObject(child)) return [];
      return [
        [
          key,
          "$value" in child
            ? toStyleDictionaryToken(child)
            : toStyleDictionaryGroup(child),
        ],
      ];
    }),
  );
}

/**
 * 기본 export의 토큰 하나를 Style Dictionary가 읽는 DTCG 토큰으로 바꾼다. 다른 속성(`$extensions` 등)은 그대로 둔다.
 * - collection을 넘는 alias(`com.figma.aliasData`): `$value`를 참조 문자열(`{color.gray.950}`)로 바꾼다
 * - `number`: px dimension(`{ value, unit: "px" }`)으로 바꾼다. 검증 규칙으로 범주가 `spacing`이나 `radius`인 것만 들어온다
 * - 색 객체(Composed Color의 계산한 색 포함): components와 alpha를 소수점 4자리로 반올림하고 `hex`를 뺀다
 * - 같은 collection 안의 alias(`{bg-surface}`): 그대로 둔다
 */
export function toStyleDictionaryToken(
  token: Record<string, unknown>,
): Record<string, unknown> {
  // 경로는 alias와 Composed Color를 찾는 데 쓰지 않으므로 비워 둔다
  const figmaToken: Token = {
    path: [],
    type: token.$type,
    value: token.$value,
    extensions: token.$extensions,
  };
  if (isReference(figmaToken.value)) return token;
  const aliasTarget = findAliasTarget(figmaToken);
  if (aliasTarget !== undefined) {
    return { ...token, $value: `{${aliasTarget}}` };
  }
  if (figmaToken.type === "number") {
    return {
      ...token,
      $type: "dimension",
      $value: { value: figmaToken.value, unit: "px" },
    };
  }
  if (figmaToken.type === "color" && isObject(figmaToken.value)) {
    return { ...token, $value: roundColor(figmaToken.value) };
  }
  return token;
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
      ? components.map(roundToFourDigits)
      : components,
    ...(alpha === undefined ? {} : { alpha: roundToFourDigits(alpha) }),
  };
}

const roundToFourDigits = (value: unknown): unknown =>
  typeof value === "number" ? Number(value.toFixed(4)) : value;
