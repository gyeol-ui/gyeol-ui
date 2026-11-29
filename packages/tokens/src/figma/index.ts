// `@gyeol-ui/tokens/figma`의 진입점이다. Figma 기본 DTCG export를 읽고 검사하는 순수 함수를 공개한다.
// Node API에 의존하지 않으므로 Figma 플러그인(브라우저)과 workflow(Node)에서 함께 쓴다.
// Style Dictionary 입력으로 바꾸는 함수는 tokens 빌드만 쓰므로 공개하지 않는다.
export {
  FIGMA_TOKEN_FILES,
  parseFigmaTokens,
  TokenValidationError,
  type FigmaTokenFiles,
  type TokenCollections,
} from "./figma-tokens.ts";
export { COLOR_SCHEMES, type ColorScheme } from "./figma-format.helper.ts";
export type { RuleName, Violation } from "./validate-tokens.helper.ts";
