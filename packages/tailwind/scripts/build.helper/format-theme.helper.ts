/** `@gyeol-ui/tokens/tokens.json`의 항목 하나. Text Style은 필드마다 CSS 변수가 따로 있고, Effect Style(`shadow`)은 CSS 변수 하나에 `box-shadow` 값이 담긴다 */
export type PublicToken =
  | {
      path: string;
      type:
        | "color"
        | "dimension"
        | "duration"
        | "easing"
        | "fontFamily"
        | "fontWeight"
        | "shadow";
      cssVariable: string;
    }
  | {
      path: string;
      type: "typography";
      cssVariables: Record<
        | "fontFamily"
        | "fontSize"
        | "fontWeight"
        | "lineHeight"
        | "letterSpacing",
        string
      >;
    };

/**
 * Semantic의 Role마다 토큰을 넣을 Tailwind namespace.
 * namespace가 `undefined`인 Role(`shadow`)은 클래스를 만들지 않는다. 그림자 색은 Effect Style 안에서만 쓰기 때문이다.
 */
export const ROLE_NAMESPACES: Readonly<Record<string, string | undefined>> = {
  bg: "--background-color",
  fg: "--text-color",
  border: "--border-color",
  outline: "--outline-color",
  shadow: undefined,
};

/** `alpha` 그룹(`bg-surface`의 투명도 단계)은 배경에 칠한다 */
const ALPHA_GROUP_NAMESPACE = "--background-color";

/**
 * 색이 아닌 Primitive의 범주 → Tailwind namespace. 토큰 경로에서 범주를 떼고 namespace 뒤에 붙인다(`spacing.4` → `--spacing-4`, `font.family.sans` → `--font-sans`).
 * 범주는 경로 한 조각(`spacing`)이거나 두 조각(`motion.duration`, `border.width`, `outline.width`)이다.
 * namespace가 `undefined`인 범주(글자 크기, 줄 높이, 굵기, 자간, 그림자 필드)는 클래스를 만들지 않는다.
 * 글자와 그림자는 Figma처럼 Text Style, Effect Style 단위로만 쓰게 해서, Figma에 없는 조합이 코드에 생기지 않게 하려는 것이다.
 */
export const CATEGORY_NAMESPACES: Readonly<Record<string, string | undefined>> =
  {
    spacing: "--spacing",
    radius: "--radius",
    // border- 접두어를 border Role 색(`--border-color-*`)과 나눠 쓴다: `border-default`는 두께, `border-border-default`는 색
    "border.width": "--border-width",
    "outline.width": "--outline-width",
    "outline.offset": "--outline-offset",
    // --duration-*로는 클래스가 생기지 않는다
    "motion.duration": "--transition-duration",
    "motion.easing": "--ease",
    "font.family": "--font",
    "font.size": undefined,
    "font.line-height": undefined,
    "font.weight": undefined,
    "font.letter-spacing": undefined,
    "shadow.offset-x": undefined,
    "shadow.offset-y": undefined,
    "shadow.blur": undefined,
    "shadow.spread": undefined,
  };

/**
 * Text Style을 넣는 namespace. `--text-body-md`(글자 크기)와 그 보조 변수(`--text-body-md--line-height`, `--letter-spacing`, `--font-weight`)로 넣어
 * `text-body-md` 하나가 네 가지를 함께 설정하게 한다. Tailwind의 `--text-*`에는 글꼴 보조 변수가 없어 글꼴은 넣지 않는다.
 */
export const TYPOGRAPHY_NAMESPACE = "--text";

/** Effect Style을 넣는 namespace. `shadow.raised` → `--shadow-raised`(`shadow-raised`) */
export const SHADOW_NAMESPACE = "--shadow";

/**
 * 토큰 하나를 `@theme`의 선언(`--text-body-md: var(…)`) 목록으로 바꾼다.
 * Style이 가리키는 Primitive와 `shadow` Role은 빈 목록이고, 표에 없는 Role이나 범주라 namespace를 정할 수 없으면 undefined를 돌려준다.
 */
export function toThemeDeclarations(token: PublicToken): string[] | undefined {
  if (token.type === "typography") {
    const [category, ...rest] = token.path.split(".");
    if (category !== "typography" || rest.length === 0) return undefined;
    const variable = `${TYPOGRAPHY_NAMESPACE}-${rest.join("-")}`;
    const { fontSize, lineHeight, letterSpacing, fontWeight } =
      token.cssVariables;
    return [
      `${variable}: var(${fontSize});`,
      `${variable}--line-height: var(${lineHeight});`,
      `${variable}--letter-spacing: var(${letterSpacing});`,
      `${variable}--font-weight: var(${fontWeight});`,
    ];
  }
  const variable = toThemeVariable(token);
  if (variable === null) return [];
  return variable === undefined
    ? undefined
    : [`${variable}: var(${token.cssVariable});`];
}

/**
 * CSS 변수 하나짜리 토큰을 `@theme`의 변수 이름으로 바꾼다.
 * 클래스를 만들지 않는 범주면 null, namespace를 정할 수 없으면 undefined를 돌려준다.
 */
function toThemeVariable(
  token: Exclude<PublicToken, { type: "typography" }>,
): string | null | undefined {
  const segments = token.path.split(".");
  if (token.type === "shadow") {
    const [category, ...rest] = segments;
    return category === "shadow" && rest.length > 0
      ? `${SHADOW_NAMESPACE}-${rest.join("-")}`
      : undefined;
  }
  if (token.type !== "color") {
    // 범주가 긴 것(`font.family`)부터 맞춰 본다
    for (const depth of [2, 1]) {
      const category = segments.slice(0, depth).join(".");
      const rest = segments.slice(depth);
      if (!(category in CATEGORY_NAMESPACES) || rest.length === 0) continue;
      const namespace = CATEGORY_NAMESPACES[category];
      return namespace === undefined ? null : `${namespace}-${rest.join("-")}`;
    }
    return undefined;
  }
  const [first, ...rest] = segments;
  const name = token.path.replaceAll(".", "-");
  if (first === "alpha" && rest.length > 0) {
    return `${ALPHA_GROUP_NAMESPACE}-${name}`;
  }
  const role = Object.keys(ROLE_NAMESPACES).find((candidate) =>
    name.startsWith(`${candidate}-`),
  );
  if (role === undefined) return undefined;
  const namespace = ROLE_NAMESPACES[role];
  return namespace === undefined ? null : `${namespace}-${name}`;
}
