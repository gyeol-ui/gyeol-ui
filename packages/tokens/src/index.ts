// `@gyeol-ui/tokens/figma`의 진입점이다. Figma 기본 DTCG export를 읽고 검사하는 순수 함수를 공개한다.
// Node API에 의존하지 않으므로 Figma 플러그인(브라우저)과 workflow(Node)에서 함께 쓴다.
export {
  COLOR_SCHEMES,
  FIGMA_TOKEN_FILES,
  type ColorScheme,
} from "./figma-token-files.ts";
export {
  parseFigmaTokens,
  TokenValidationError,
  type FigmaTokenFiles,
  type TokenCollections,
} from "./parse-figma-tokens.ts";
export type { RuleName, Violation } from "./parse-figma-tokens.helper/rule.ts";
