/** `@gyeol-ui/tokens/tokens.json`의 항목 하나. 모르는 `type`을 걸러 내려고 `type`을 문자열로 받는다 */
export interface PublicToken {
  path: string;
  type: string;
  cssVariable: string;
}

/** 범주별 스토리에 보여줄 Token 하나 */
export interface CategoryToken {
  path: string;
  cssVariable: string;
}

/** 토큰 스토리의 범주. 스토리 하나가 범주 하나다 */
export type TokenCategory =
  "color" | "spacing" | "radius" | "motion" | "focusRing";

export type TokensByCategory = Record<TokenCategory, CategoryToken[]>;

/** 색이 아닌 토큰의 `type`마다, 경로 앞부분(범주나 범주.그룹) → 범주 */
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

/** 포커스 링 색의 Role. width, offset과 함께 써야 포커스 링이 되므로 색 범주가 아니라 포커스 링 범주에 넣는다 */
const FOCUS_RING_ROLE = "outline";

/**
 * 토큰 하나가 들어갈 범주를 찾는다.
 * `color`는 `outline` Role만 포커스 링이고 나머지는 색이다.
 * 나머지는 경로의 앞부분(`spacing.4` → `spacing`, `motion.duration.fast` → `motion`, `outline.width.focus` → 포커스 링)으로 나눈다.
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
  };
  const unknownTokens: string[] = [];
  for (const token of tokens) {
    const category = findCategory(token);
    if (category === undefined) {
      unknownTokens.push(`${token.path}(${token.type})`);
    } else {
      groups[category].push({
        path: token.path,
        cssVariable: token.cssVariable,
      });
    }
  }
  if (unknownTokens.length > 0) {
    throw new Error(
      `토큰 스토리의 범주를 정할 수 없는 토큰이 있다. type이 color이거나, ${Object.entries(
        TYPE_CATEGORIES,
      )
        .map(
          ([type, categories]) =>
            `${type}이면서 경로가 ${Object.keys(categories)
              .map((prefix) => `${prefix}.*`)
              .join(", ")}`,
        )
        .join(", ")} 중 하나여야 한다: ${unknownTokens.join(", ")}`,
    );
  }
  return groups;
}
