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
 * 모든 Text Style의 `lineHeight`가 줄 높이 Primitive(`font.line-height.*`)를 가리키는지 검사한다.
 * 값이 24px로 같더라도 간격(`spacing.6`)이나 글자 크기를 가리키면 위반이다. 간격을 바꿀 때 줄 높이까지 함께 바뀌기 때문이다.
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
    return target === undefined || isLineHeight(target)
      ? []
      : toViolation({
          file,
          token,
          rule: "typography-line-height",
          detail: `lineHeight는 ${LINE_HEIGHT_GROUP.join(".")}.* Primitive를 가리켜야 한다. 지금은 ${lineHeight}다`,
        });
  });
}

/** 줄 높이 Primitive(`font.line-height.*`의 `number`)인지 */
const isLineHeight = (token: Token): boolean =>
  token.type === "number" &&
  LINE_HEIGHT_GROUP.every((name, index) => token.path[index] === name);

const LINE_HEIGHT_GROUP = ["font", "line-height"];
