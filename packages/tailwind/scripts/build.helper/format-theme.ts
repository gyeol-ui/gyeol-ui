import {
  CATEGORY_NAMESPACES,
  type PublicToken,
  ROLE_NAMESPACES,
  toThemeDeclarations,
} from "./format-theme.helper.ts";

export type { PublicToken };

/**
 * 공개 토큰 목록으로 Tailwind 테마(`theme.css`) 텍스트를 쓴다.
 * 표에 없는 Role이나 범주의 토큰이 있으면, 그런 토큰의 경로를 모두 담아 실패한다.
 */
export function formatTheme(tokens: readonly PublicToken[]): string {
  const declarations: string[] = [];
  const unknownPaths: string[] = [];
  for (const token of tokens) {
    const tokenDeclarations = toThemeDeclarations(token);
    if (tokenDeclarations === undefined) {
      unknownPaths.push(token.path);
    } else {
      declarations.push(...tokenDeclarations.map((line) => `  ${line}`));
    }
  }
  if (unknownPaths.length > 0) {
    throw new Error(
      `Tailwind namespace를 정할 수 없는 토큰이 있다. Role(${Object.keys(ROLE_NAMESPACES).join(", ")}), alpha 그룹, 범주(${Object.keys(CATEGORY_NAMESPACES).join(", ")}) 중 하나여야 한다: ${unknownPaths.join(", ")}`,
    );
  }
  return [
    `@import "@gyeol-ui/tokens/tokens.css";`,
    "",
    "@theme inline {",
    "  --color-*: initial;",
    "  --spacing: initial;",
    "  --radius-*: initial;",
    "  --ease-*: initial;",
    // 애니메이션은 토큰이 없다. 로딩 표시에 쓰는 회전(animate-spin)만 Tailwind 기본값 그대로 남기고 나머지를 지운다.
    // namespace째(--animate-*) 비우면 spin도 사라진다
    "  --animate-ping: initial;",
    "  --animate-pulse: initial;",
    "  --animate-bounce: initial;",
    // Tailwind 기본 글꼴, 글자 크기, 굵기, 자간, 줄 높이를 지운다. 글자는 Text Style과 글꼴 토큰으로만 쓴다
    "  --font-*: initial;",
    "  --text-*: initial;",
    "  --font-weight-*: initial;",
    "  --tracking-*: initial;",
    "  --leading-*: initial;",
    // Tailwind 기본 그림자를 지운다. 그림자는 Effect Style로만 쓴다.
    // 토큰과 대응하지 않는 이웃 namespace(inset, drop, 글자 그림자)도 디자인 시스템 밖의 그림자가 들어오지 않게 비운다
    "  --shadow-*: initial;",
    "  --inset-shadow-*: initial;",
    "  --drop-shadow-*: initial;",
    "  --text-shadow-*: initial;",
    "  --spacing-0: 0px;",
    ...formatDefaults(tokens),
    ...declarations,
    "}",
    "",
    // 토큰의 Color Scheme 규칙과 같게 켠다: OS가 dark이고 <html>에 data-color-scheme="light"가 없을 때, 또는 <html data-color-scheme="dark">일 때.
    // :where()로 감싸 명시도를 클래스 하나로 유지한다.
    "@custom-variant dark {",
    "  @media (prefers-color-scheme: dark) {",
    `    &:where(:root:not([data-color-scheme="light"]), :root:not([data-color-scheme="light"]) *) { @slot; }`,
    "  }",
    `  &:where(:root[data-color-scheme="dark"], :root[data-color-scheme="dark"] *) { @slot; }`,
    "}",
    "",
  ].join("\n");
}

/**
 * Tailwind가 클래스 없이 쓰는 기본값을 토큰으로 둔다. 토큰이 없으면 두지 않아 Tailwind 기본값이 남는다.
 * - `transition` 클래스의 시간과 easing: 비우면 `transition` 클래스의 시간이 0초가 된다
 * - Preflight가 `html`에 적용하는 글꼴: 컴포넌트는 글꼴 클래스 없이 물려받는다
 */
function formatDefaults(tokens: readonly PublicToken[]): string[] {
  return DEFAULTS.flatMap(({ variable, path }) => {
    const token = tokens.find((candidate) => candidate.path === path);
    return token && "cssVariable" in token
      ? [`  ${variable}: var(${token.cssVariable});`]
      : [];
  });
}

const DEFAULTS = [
  { variable: "--default-transition-duration", path: "motion.duration.normal" },
  {
    variable: "--default-transition-timing-function",
    path: "motion.easing.standard",
  },
  { variable: "--default-font-family", path: "font.family.sans" },
] as const;
