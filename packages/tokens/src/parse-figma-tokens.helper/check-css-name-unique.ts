// 검사 규칙 `css-name-unique`. parse-figma-tokens.ts가 쓰는 순수 함수이고, 입력과 출력은 check-css-name-unique.test.ts에서 볼 수 있다.
import { type Token } from "../read-figma-export.ts";
import {
  formatTokenLocation,
  type TokenFile,
  toViolation,
  type Violation,
} from "./rule.ts";

/**
 * CSS 변수 이름에서 접두사(`--gyeol-`)를 뺀 부분. Style Dictionary의 name/kebab처럼 경로를 `-`로 잇는다.
 * kebab-case가 아닌 이름 칸은 kebab-case 규칙이 따로 알린다.
 */
const toCssName = (token: Token): string => token.path.join("-");

/**
 * 모든 토큰의 CSS 변수 이름이 서로 달라야 한다 (`alpha.90`과 `alpha-90`은 모두 `--gyeol-alpha-90`).
 * `tokenFile`의 토큰을 앞에서부터 보며, `taken`(이미 쓰인 이름 → 그 토큰의 위치)이나 같은 파일의 앞 토큰과 겹치면 알린다.
 */
export function checkCssNameUnique({
  tokenFile: { file, tokens },
  taken,
}: {
  tokenFile: TokenFile;
  taken: ReadonlyMap<string, string>;
}): Violation[] {
  const seen = new Map(taken);
  return tokens.flatMap((token) => {
    const name = toCssName(token);
    const owner = seen.get(name);
    if (owner === undefined) {
      seen.set(name, formatTokenLocation({ file, token }));
      return [];
    }
    return toViolation({
      file,
      token,
      rule: "css-name-unique",
      detail: `CSS 변수 이름 --gyeol-${name}이 ${owner}와 겹친다`,
    });
  });
}

/** 파일의 토큰이 쓰는 CSS 변수 이름 → 그 토큰의 위치. 이름이 겹치면 앞의 토큰을 남긴다 */
export const indexCssNames = ({
  file,
  tokens,
}: TokenFile): Map<string, string> =>
  new Map(
    tokens
      .toReversed()
      .map((token) => [toCssName(token), formatTokenLocation({ file, token })]),
  );
