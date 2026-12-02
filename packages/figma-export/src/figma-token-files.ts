/** Semantic collection의 mode. Color Scheme마다 파일 하나다 */
export const COLOR_SCHEMES = ["light", "dark"] as const;

export type ColorScheme = (typeof COLOR_SCHEMES)[number];

/** 토큰 폴더 기준 토큰 파일 경로. Figma collection의 mode 하나가 파일 하나다(`<collection>/<mode>.tokens.json`) */
export const FIGMA_TOKEN_FILES: {
  readonly primitive: string;
  readonly semantic: Readonly<Record<ColorScheme, string>>;
  /** Text Style을 DTCG 복합 토큰으로 담는 파일. 기본 export가 아니라 플러그인이 만든다(ADR-0012) */
  readonly style: string;
} = {
  primitive: "Primitive/default.tokens.json",
  semantic: {
    light: "Semantic/light.tokens.json",
    dark: "Semantic/dark.tokens.json",
  },
  style: "Style/default.tokens.json",
};
