// 토큰 폴더에 어떤 파일이 있어야 하는지 정한다. Figma collection의 mode 하나가 파일 하나다.
// parseFigmaTokens와 검사 규칙, 빌드 스크립트가 함께 쓴다.

/** Semantic collection의 mode. Color Scheme마다 파일 하나다 */
export const COLOR_SCHEMES = ["light", "dark"] as const;

export type ColorScheme = (typeof COLOR_SCHEMES)[number];

/** 토큰 폴더 기준 토큰 파일 경로. Figma collection의 mode 하나가 파일 하나다(`<collection>/<mode>.tokens.json`) */
export const FIGMA_TOKEN_FILES: {
  readonly primitive: string;
  readonly semantic: Readonly<Record<ColorScheme, string>>;
} = {
  primitive: "Primitive/default.tokens.json",
  semantic: {
    light: "Semantic/light.tokens.json",
    dark: "Semantic/dark.tokens.json",
  },
};
