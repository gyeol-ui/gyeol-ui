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
 * Text Style의 `lineHeight`는 줄 높이 Primitive(`font.line-height.*`, px로 출력되는 `number`)를 가리킨다.
 * DTCG 표준은 글자 크기의 배수지만, Figma의 줄 높이 변수가 px라서 이 파일은 px 참조를 적는다.
 * 간격(`spacing.6`)이나 글자 크기처럼 값이 우연히 맞는 다른 범주를 가리키면, 그 범주가 바뀔 때 줄 높이도 함께 바뀌므로 막는다.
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

/** 줄 높이 Primitive인지. `number-category`로 `font` 범주의 `number`만 들어오고, 빌드가 px로 출력한다 */
const isLineHeight = (token: Token): boolean =>
  token.type === "number" &&
  LINE_HEIGHT_GROUP.every((name, index) => token.path[index] === name);

const LINE_HEIGHT_GROUP = ["font", "line-height"];
