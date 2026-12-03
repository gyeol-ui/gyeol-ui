import {
  findShadowReferences,
  findTypographyReferences,
  type Token,
} from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * Style의 필드 중 Semantic을 가리킬 수 있는 것은 Effect Style의 `color`뿐인지 검사한다.
 * 글자 크기나 blur 같은 필드가 Semantic 색(`{bg-surface}`)을 가리키면 `font-size: var(--gyeol-bg-surface)`처럼 깨진 CSS가 나온다.
 */
export function checkStyleSemanticTarget({
  tokenFile: { file, tokens },
  semantic,
}: {
  tokenFile: TokenFile;
  /** Semantic 토큰 경로 */
  semantic: ReadonlySet<string>;
}): TokenViolation[] {
  return tokens.flatMap((token) => {
    const wrong = findNonColorFields(token).filter(({ target }) =>
      semantic.has(target),
    );
    return wrong.length === 0
      ? []
      : toViolation({
          file,
          token,
          rule: "style-semantic-target",
          detail: `Semantic은 Effect Style의 color만 가리킬 수 있다. 지금은 ${wrong.map(({ field, target }) => `${field} → ${target}`).join(", ")}다`,
        });
  });
}

/** Style의 필드 중 Effect Style의 `color`를 뺀 필드마다 필드 이름과 참조 대상 */
const findNonColorFields = (
  token: Token,
): { field: string; target: string }[] =>
  [
    findTypographyReferences(token),
    ...findShadowReferences(token).map(({ color: _color, ...rest }) => rest),
  ].flatMap((references) =>
    Object.entries(references).map(([field, target]) => ({ field, target })),
  );
