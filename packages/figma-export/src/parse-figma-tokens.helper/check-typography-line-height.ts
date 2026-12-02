import {
  findTypographyReferences,
  joinTokenPath,
  type Token,
} from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * Text Style의 `lineHeight`는 px로 출력되는 Primitive(`number`, `font.weight` 밖)를 가리킨다.
 * DTCG 표준은 글자 크기의 배수지만, Figma의 줄 높이 변수가 px라서 이 파일은 px 참조를 적는다.
 * 참조 대상이 `referable`에 없으면 `reference-exists`가 알리므로 건너뛴다.
 */
export function checkTypographyLineHeight({
  tokenFile: { file, tokens },
  referable,
}: {
  tokenFile: TokenFile;
  /** Style이 가리킬 수 있는 토큰(Primitive와 Semantic) */
  referable: readonly Token[];
}): TokenViolation[] {
  return tokens.flatMap((token) => {
    const { lineHeight } = findTypographyReferences(token);
    if (lineHeight === undefined) return [];
    const target = referable.find(
      (candidate) => joinTokenPath(candidate) === lineHeight,
    );
    return target === undefined || isPxNumber(target)
      ? []
      : toViolation({
          file,
          token,
          rule: "typography-line-height",
          detail: `lineHeight는 px Primitive(font.weight 밖의 number)를 가리켜야 한다. 지금은 ${lineHeight}다`,
        });
  });
}

/** 빌드가 px로 출력하는 토큰인지. `number` 중 `font.weight`만 단위 없는 숫자다 */
const isPxNumber = (token: Token): boolean =>
  token.type === "number" &&
  !(token.path[0] === "font" && token.path[1] === "weight");
