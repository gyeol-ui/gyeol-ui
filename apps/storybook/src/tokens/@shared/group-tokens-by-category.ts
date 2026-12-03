/**
 * `@gyeol-ui/tokens/tokens.json`의 항목 하나. 모르는 `type`을 걸러 내려고 `type`을 문자열로 받는다.
 * Text Style(`typography`)은 `cssVariable` 대신 필드마다 CSS 변수를 담은 `cssVariables`가 있다. Effect Style(`shadow`)은 `cssVariable` 하나에 `box-shadow` 값이 담긴다.
 */
export interface PublicToken {
  path: string;
  type: string;
  cssVariable?: string;
  cssVariables?: Readonly<Record<string, string>>;
}

/** 범주별 스토리에 보여줄 Token 하나 */
export interface CategoryToken {
  path: string;
  cssVariable: string;
}

/** Text Style 스토리에 보여줄 Style 하나. 필드 이름(`fontSize` 등) → CSS 변수 */
export interface TypographyToken {
  path: string;
  cssVariables: Readonly<Record<string, string>>;
}

/** CSS 변수 하나짜리 Token을 표로 보여주는 범주. 스토리 하나가 범주 하나다 */
export type TokenCategory =
  "color" | "spacing" | "radius" | "motion" | "focusRing";

export type TokensByCategory = Record<TokenCategory, CategoryToken[]> & {
  typography: TypographyToken[];
  /** Effect Style(`shadow.*`). Color Scheme마다 상자를 따로 그려야 해서 표 범주와 따로 둔다 */
  shadow: CategoryToken[];
};

/**
 * 색이 아닌 토큰이 어느 범주로 가는지 정한 표.
 * 바깥 키는 토큰의 `type`이고, 안쪽은 "경로가 이 앞부분으로 시작하면 → 이 범주"다.
 * 대부분 경로의 첫 조각(`spacing`)만 보지만, `outline`은 아래의 `width`와 `offset`을 포커스 링 범주로 보내야 해서 두 조각(`outline.width`)까지 본다.
 * @example `dimension` + `spacing.4` → `spacing`, `dimension` + `outline.width.focus` → `focusRing`, `duration` + `motion.duration.fast` → `motion`
 */
const TYPE_CATEGORIES: Readonly<
  Record<string, Readonly<Record<string, TokenCategory>>>
> = {
  dimension: {
    spacing: "spacing",
    radius: "radius",
    "outline.width": "focusRing",
    "outline.offset": "focusRing",
  },
  duration: { motion: "motion" },
  easing: { motion: "motion" },
};

/**
 * 포커스 링 색의 Role. 이 Role로 시작하는 색(`outline-focus`)은 색 범주가 아니라 포커스 링 범주에 넣는다.
 * 포커스 링은 색, 두께(`outline.width`), 간격(`outline.offset`)이 함께 있어야 그려지므로, 셋을 한 스토리에서 같이 보여 주려는 것이다.
 */
const FOCUS_RING_ROLE = "outline";

/**
 * 토큰 하나가 들어갈 범주를 찾는다. 두 단계로 나눈다.
 * 1. 색이면 이름이 `outline-`으로 시작할 때만 포커스 링이고, 나머지는 모두 색이다.
 * 2. 색이 아니면 `TYPE_CATEGORIES`에서 `type`과 경로 앞부분이 맞는 범주를 찾는다. 맞는 것이 없으면 `undefined`다.
 * 색 경로는 조각을 `-`로 잇고(`outline-focus`) 나머지는 `.`으로 이으므로(`outline.width.focus`), 두 단계에서 붙이는 구분자가 다르다.
 * @example `bg-surface` → `color`, `outline-focus` → `focusRing`, `spacing.4` → `spacing`, `outline.width.focus` → `focusRing`
 */
function findCategory(token: PublicToken): TokenCategory | undefined {
  if (token.type === "color") {
    return token.path.startsWith(`${FOCUS_RING_ROLE}-`) ? "focusRing" : "color";
  }
  const categories = TYPE_CATEGORIES[token.type];
  if (categories === undefined) return undefined;
  const prefix = Object.keys(categories).find((candidate) =>
    token.path.startsWith(`${candidate}.`),
  );
  return prefix === undefined ? undefined : categories[prefix];
}

/**
 * 공개 토큰 목록을 범주별로 나눈다. 범주 안의 순서는 공개 토큰 목록의 순서를 따른다.
 * 글자 Primitive(`font.*`)는 Text Style의 필드 값으로 보여주므로 따로 넣지 않는다. 그림자 Primitive(`shadow.*`의 `dimension`)도 Effect Style 안에서만 쓰므로 넣지 않는다.
 * 범주를 정할 수 없는 토큰(모르는 `type`이나 범주)이 있으면, 그런 토큰을 모두 담아 실패한다.
 */
export function groupTokensByCategory(
  tokens: readonly PublicToken[],
): TokensByCategory {
  const groups: TokensByCategory = {
    color: [],
    spacing: [],
    radius: [],
    motion: [],
    focusRing: [],
    typography: [],
    shadow: [],
  };
  const unknownTokens: string[] = [];
  for (const token of tokens) {
    const { path, type, cssVariable, cssVariables } = token;
    if (type === "typography" && cssVariables !== undefined) {
      groups.typography.push({ path, cssVariables });
      continue;
    }
    if (
      type === "shadow" &&
      path.startsWith(`${SHADOW_CATEGORY}.`) &&
      cssVariable !== undefined
    ) {
      groups.shadow.push({ path, cssVariable });
      continue;
    }
    if (isFontPrimitive(token) || isShadowPrimitive(token)) continue;
    const category = findCategory(token);
    if (category === undefined || cssVariable === undefined) {
      unknownTokens.push(`${path}(${type})`);
    } else {
      groups[category].push({ path, cssVariable });
    }
  }
  if (unknownTokens.length > 0) {
    throw new Error(
      `토큰 스토리의 범주를 정할 수 없는 토큰이 있다. type이 color나 typography이거나, 경로가 ${SHADOW_CATEGORY}.*인 shadow이거나, ${Object.entries(
        TYPE_CATEGORIES,
      )
        .map(
          ([type, categories]) =>
            `${type}이면서 경로가 ${Object.keys(categories)
              .map((prefix) => `${prefix}.*`)
              .join(", ")}`,
        )
        .join(
          ", ",
        )}이거나, 글자 Primitive(font.*)나 그림자 Primitive(${SHADOW_CATEGORY}.*의 dimension)여야 한다: ${unknownTokens.join(", ")}`,
    );
  }
  return groups;
}

/** 글자 Primitive(`font.family`, `font.size` 등)인지 판단한다 */
const isFontPrimitive = ({ path, type }: PublicToken) =>
  path.startsWith("font.") && FONT_PRIMITIVE_TYPES.includes(type);

const FONT_PRIMITIVE_TYPES = ["fontFamily", "dimension", "fontWeight"];

/** Effect Style과 그림자 Primitive의 경로 첫 조각 */
const SHADOW_CATEGORY = "shadow";

/** 그림자 Primitive(`shadow.offset-y.sm`, `shadow.blur.sm` 등)인지 판단한다 */
const isShadowPrimitive = ({ path, type }: PublicToken) =>
  path.startsWith(`${SHADOW_CATEGORY}.`) && type === "dimension";
