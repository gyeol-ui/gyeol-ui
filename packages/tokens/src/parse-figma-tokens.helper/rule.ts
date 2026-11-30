// 검사 규칙 파일들이 함께 쓰는 타입과 위반을 만드는 함수다.
import { joinTokenPath, type Token } from "../read-figma-export.ts";

/** 검증 규칙의 이름. 오류 메시지에 나오고, README의 규칙 표와 같다 */
export type RuleName =
  | "token-files"
  | "token-json"
  | "primitive-real-value"
  | "semantic-alias"
  | "semantic-color"
  | "semantic-names-match"
  | "semantic-role"
  | "path-structure"
  | "kebab-case"
  | "css-name-unique"
  | "color-srgb"
  | "number-category"
  | "reference-exists"
  | "reference-no-cycle";

/** 규칙 하나를 어긴 토큰(또는 파일) 하나 */
export interface Violation {
  /** 토큰 폴더 기준 파일 경로. 예: `Semantic/light.tokens.json` */
  file: string;
  /** 토큰 경로를 `.`로 이은 것. 예: `color.gray.900`. 파일 자체의 위반(`token-files`, `token-json`)이면 빈 문자열이다 */
  path: string;
  rule: RuleName;
  /** 무엇이 잘못됐는지 사람이 읽는 설명 */
  detail: string;
}

/** 토큰 파일 하나에서 읽은 토큰 */
export interface TokenFile {
  /** 토큰 폴더 기준 파일 경로 */
  file: string;
  tokens: Token[];
}

/** 다른 위반의 설명에 쓰는 토큰의 위치. 예: `Semantic/light.tokens.json alpha.90` */
export const formatTokenLocation = ({
  file,
  token,
}: {
  file: string;
  token: Token;
}): string => `${file} ${joinTokenPath(token)}`;

/** `file`의 `token`이 `rule`을 어겼다는 위반을 만든다 */
export const toViolation = ({
  file,
  token,
  rule,
  detail,
}: {
  file: string;
  token: Token;
  rule: RuleName;
  detail: string;
}): Violation => ({ file, path: joinTokenPath(token), rule, detail });
