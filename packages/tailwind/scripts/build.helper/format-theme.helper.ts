/** `@gyeol-ui/tokens/tokens.json`의 항목 하나 */
export interface PublicToken {
  path: string;
  type: "color" | "dimension" | "duration" | "easing";
  cssVariable: string;
}

/** Semantic의 Role마다 토큰을 넣을 Tailwind namespace */
export const ROLE_NAMESPACES: Readonly<Record<string, string>> = {
  bg: "--background-color",
  fg: "--text-color",
  border: "--border-color",
  outline: "--outline-color",
  "ring-offset": "--ring-offset-color",
};

/** `alpha` 그룹(`bg-surface`의 투명도 단계)은 배경에 칠한다 */
const ALPHA_GROUP_NAMESPACE = "--background-color";

/**
 * 색이 아닌 Primitive의 범주(경로 앞부분)마다 토큰을 넣을 Tailwind namespace. 이름에서 범주를 뗀다.
 * 범주는 경로 한 칸(`spacing`)이거나 두 칸(`motion.duration`, `outline.width`)이다.
 */
export const CATEGORY_NAMESPACES: Readonly<Record<string, string>> = {
  spacing: "--spacing",
  radius: "--radius",
  "outline.width": "--outline-width",
  "outline.offset": "--outline-offset",
  // --duration-*로는 클래스가 생기지 않는다
  "motion.duration": "--transition-duration",
  "motion.easing": "--ease",
};

/**
 * 토큰 하나를 `@theme`의 변수 이름으로 바꾼다.
 * 표에 없는 Role이나 범주라 namespace를 정할 수 없으면 undefined를 돌려준다.
 */
export function toThemeVariable(token: PublicToken): string | undefined {
  if (token.type !== "color") {
    const category = Object.keys(CATEGORY_NAMESPACES).find((candidate) =>
      token.path.startsWith(`${candidate}.`),
    );
    return category === undefined
      ? undefined
      : `${CATEGORY_NAMESPACES[category]}-${token.path
          .slice(category.length + 1)
          .replaceAll(".", "-")}`;
  }
  const [first, ...rest] = token.path.split(".");
  const name = token.path.replaceAll(".", "-");
  if (first === "alpha" && rest.length > 0) {
    return `${ALPHA_GROUP_NAMESPACE}-${name}`;
  }
  const role = Object.keys(ROLE_NAMESPACES).find(
    (candidate) => name === candidate || name.startsWith(`${candidate}-`),
  );
  return role && `${ROLE_NAMESPACES[role]}-${name}`;
}
