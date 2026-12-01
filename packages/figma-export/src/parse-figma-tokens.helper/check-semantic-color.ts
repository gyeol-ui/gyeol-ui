import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/** Semantic의 타입은 색만 허용한다 */
export function checkSemanticColor({
  file,
  tokens,
}: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) =>
    token.type === "color"
      ? []
      : toViolation({
          file,
          token,
          rule: "semantic-color",
          detail: `Semantic의 $type은 color여야 한다. 지금은 ${JSON.stringify(token.type) ?? "없음"}이다`,
        }),
  );
}
