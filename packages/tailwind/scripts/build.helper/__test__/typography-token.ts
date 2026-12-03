import type { PublicToken } from "../format-theme.helper.ts";

/**
 * Text Style 공개 토큰을 만든다. 속성마다 `@gyeol-ui/tokens`가 내는 CSS 변수 이름을 쓴다.
 * @example
 * toTypographyToken("body.md")
 * // { path: "typography.body.md", type: "typography",
 * //   cssVariables: { fontFamily: "--gyeol-typography-body-md-font-family", fontSize: "--gyeol-typography-body-md-font-size", … } }
 */
export function toTypographyToken(name: string): PublicToken {
  const prefix = `--gyeol-typography-${name.replaceAll(".", "-")}`;
  return {
    path: `typography.${name}`,
    type: "typography",
    cssVariables: {
      fontFamily: `${prefix}-font-family`,
      fontSize: `${prefix}-font-size`,
      fontWeight: `${prefix}-font-weight`,
      lineHeight: `${prefix}-line-height`,
      letterSpacing: `${prefix}-letter-spacing`,
    },
  };
}
