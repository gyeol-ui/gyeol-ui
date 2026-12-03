import { joinTokenPath, type Token } from "../read-figma-export.ts";

/** 토큰 JSON 검증 규칙의 이름. 오류 메시지에 나오고, README의 규칙 표와 같다 */
export type TokenRuleName =
  | "token-files"
  | "token-json"
  | "primitive-real-value"
  | "primitive-type"
  | "duration-ms"
  | "easing-css"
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
  | "style-type"
  | "style-path"
  | "style-reference"
  | "shadow-inset"
  | "shadow-color"
  | "style-semantic-target"
  | "typography-font-family"
  | "typography-line-height";

/** 아이콘 SVG 검증 규칙의 이름. 오류 메시지에 나오고, README의 규칙 표와 같다 */
export type IconRuleName =
  | "icon-name"
  | "icon-name-unique"
  | "icon-svg"
  | "icon-size"
  | "icon-element"
  | "icon-color";

/** 토큰 JSON 규칙 하나를 어긴 토큰(또는 파일) 하나 */
export interface TokenViolation {
  /** 토큰 폴더 기준 파일 경로. 예: `Semantic/light.tokens.json` */
  file: string;
  /** 토큰 경로를 `.`로 이은 것. 예: `color.gray.900`. 토큰 하나가 아니라 파일의 위반(`token-files`, `token-json`)이면 없다 */
  path?: string;
  rule: TokenRuleName;
  /** 무엇이 잘못됐는지 사람이 읽는 설명 */
  detail: string;
}

/** 아이콘 SVG 규칙 하나를 어긴 파일 하나. 파일 하나가 곧 Icon 하나다 */
export interface IconViolation {
  /** 아이콘 SVG 폴더 기준 파일 경로. 예: `chevron-down.svg` */
  file: string;
  rule: IconRuleName;
  /** 무엇이 잘못됐는지 사람이 읽는 설명 */
  detail: string;
}

/** 동기화 workflow의 dispatch input 자체가 깨졌다는 위반. 파일이 아니라 input 전체의 위반이다 */
export interface InputViolation {
  rule: "dispatch-input";
  /** 무엇이 잘못됐는지 사람이 읽는 설명 */
  detail: string;
}

/**
 * 위반 하나를 사람이 읽는 한 줄로 쓴다. 위반에 없는 파일과 토큰 경로는 뺀다.
 * 예: `Semantic/light.tokens.json ring-offset [reference-exists] …`, `chevron-down.svg [icon-color] …`, `[dispatch-input] base64가 아니다`
 */
export const formatViolation = (
  violation: TokenViolation | IconViolation | InputViolation,
): string =>
  [
    "file" in violation ? violation.file : undefined,
    "path" in violation ? violation.path : undefined,
    `[${violation.rule}]`,
    violation.detail,
  ]
    .filter(Boolean)
    .join(" ");

/**
 * 검증 대상이 규칙을 어겼을 때 던지는 오류의 공통 구현. 위반을 모두 담는다.
 * 메시지 첫 줄의 주어만 다르고 나머지는 같으므로, 대상마다 이 클래스를 이어받아 주어와 `name`만 정한다.
 */
export class ValidationError<
  V extends TokenViolation | IconViolation,
> extends Error {
  readonly violations: readonly V[];

  constructor({
    subject,
    violations,
  }: {
    /** 메시지 첫 줄의 주어. 대상마다 조사가 달라 조사까지 넣는다. 예: `토큰 JSON이`, `아이콘 SVG가` */
    subject: string;
    violations: readonly V[];
  }) {
    super(
      [
        `${subject} 규칙을 ${violations.length}곳에서 어겼다.`,
        ...violations.map((violation) => `  ${formatViolation(violation)}`),
      ].join("\n"),
    );
    this.violations = violations;
  }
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
  rule: TokenRuleName;
  detail: string;
}): TokenViolation => ({ file, path: joinTokenPath(token), rule, detail });
