import type { CategoryToken } from "../@shared/group-tokens-by-category.ts";

/** 포커스 링 하나를 그리는 CSS 변수 이름. 이름이 같은 토큰이 없는 칸은 빠진다 */
export interface FocusRingVariables {
  width?: string;
  offset?: string;
  color?: string;
}

/**
 * 포커스 링 범주의 토큰 `path`와 이름이 같은 width, offset, 색 토큰을 `tokens`에서 찾아 CSS 변수 이름을 돌려준다.
 * 이름은 경로에서 칸의 앞부분을 뗀 것이다(`outline.width.focus`, `outline-focus` → `focus`).
 * 세 토큰은 Tailwind에서 `outline-focus outline-offset-focus outline-outline-focus`처럼 같은 이름으로 함께 쓴다.
 * @example
 * findFocusRingVariables({ tokens, path: "outline-focus" })
 * // { width: "--gyeol-outline-width-focus", offset: "--gyeol-outline-offset-focus", color: "--gyeol-outline-focus" }
 */
export function findFocusRingVariables({
  tokens,
  path,
}: {
  tokens: readonly CategoryToken[];
  path: string;
}): FocusRingVariables {
  const prefix = Object.values(FOCUS_RING_PREFIXES).find((candidate) =>
    path.startsWith(candidate),
  );
  if (prefix === undefined) return {};
  const name = path.slice(prefix.length);
  return Object.fromEntries(
    Object.entries(FOCUS_RING_PREFIXES).flatMap(([slot, slotPrefix]) => {
      const token = tokens.find(
        (candidate) => candidate.path === `${slotPrefix}${name}`,
      );
      return token === undefined ? [] : [[slot, token.cssVariable]];
    }),
  );
}

/** 포커스 링 칸마다 토큰 경로의 앞부분. 뒤에 링 이름(`focus`)이 붙는다 */
const FOCUS_RING_PREFIXES = {
  width: "outline.width.",
  offset: "outline.offset.",
  color: "outline-",
} as const;
