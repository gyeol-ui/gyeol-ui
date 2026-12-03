/** `@gyeol-ui/tokens/tokens.json`의 항목 하나. Text Style은 필드마다 CSS 변수가 따로 있다 */
export type PublicToken =
  | {
      path: string;
      type:
        | "color"
        | "dimension"
        | "duration"
        | "easing"
        | "fontFamily"
        | "fontWeight";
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
 * 색이 아닌 Primitive의 범주(경로 앞부분)마다 토큰을 넣을 Tailwind namespace. 이름에서 범주를 뗀다(`font.family.sans` → `--font-sans`).
 * 범주는 경로 한 칸(`spacing`)이거나 두 칸(`motion.duration`, `outline.width`)이다.
 * namespace가 `undefined`인 범주는 Text Style이 가리키는 글자 Primitive라 클래스를 만들지 않는다.
 * 디자이너가 적용하는 단위가 Style이라서, 필드를 따로 쓰면 Figma에 없는 조합이 생기기 때문이다.
 */
export const CATEGORY_NAMESPACES: Readonly<Record<string, string | undefined>> =
  {
    spacing: "--spacing",
    radius: "--radius",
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
  };

/** Text Style → `--text-*`. 줄 높이, 자간, 굵기는 Tailwind `--text-*`의 보조 변수로 넣는다. 글꼴은 `--font-*`가 따로 낸다 */
export const TYPOGRAPHY_NAMESPACE = "--text";

/**
 * 토큰 하나를 `@theme`의 선언(`--text-body-md: var(…)`) 목록으로 바꾼다.
 * Text Style이 가리키는 글자 Primitive는 빈 목록이고, 표에 없는 Role이나 범주라 namespace를 정할 수 없으면 undefined를 돌려준다.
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
  const role = Object.keys(ROLE_NAMESPACES).find(
    (candidate) => name === candidate || name.startsWith(`${candidate}-`),
  );
  return role && `${ROLE_NAMESPACES[role]}-${name}`;
}
