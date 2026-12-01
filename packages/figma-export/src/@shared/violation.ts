import { joinTokenPath, type Token } from "../read-figma-export.ts";

/** 검증 규칙의 이름. 오류 메시지에 나오고, README의 규칙 표와 같다 */
export type RuleName =
  | "dispatch-input"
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
  | "reference-no-cycle"
  | "icon-name"
  | "icon-name-unique"
  | "icon-svg"
  | "icon-size"
  | "icon-element"
  | "icon-color";

/** 규칙 하나를 어긴 토큰(또는 파일) 하나 */
export interface Violation {
  /** 묶음 폴더 기준 파일 경로. 예: `Semantic/light.tokens.json`. dispatch input 전체의 위반(`dispatch-input`)이면 빈 문자열이다 */
  file: string;
  /** 토큰 경로를 `.`로 이은 것. 예: `color.gray.900`. 토큰이 아니라 파일이나 input의 위반(`dispatch-input`, `token-files`, `token-json`, `icon-*`)이면 빈 문자열이다 */
  path: string;
  rule: RuleName;
  /** 무엇이 잘못됐는지 사람이 읽는 설명 */
  detail: string;
}

/**
 * 위반 하나를 사람이 읽는 한 줄로 쓴다. 비어 있는 파일과 토큰 경로는 뺀다.
 * 예: `Semantic/light.tokens.json ring-offset [reference-exists] …`, `[dispatch-input] base64가 아니다`
 */
export const formatViolation = ({
  file,
  path,
  rule,
  detail,
}: Violation): string =>
  [file, path, `[${rule}]`, detail].filter(Boolean).join(" ");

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
