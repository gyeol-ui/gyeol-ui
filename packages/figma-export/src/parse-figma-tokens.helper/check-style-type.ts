import { isObject } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/** Style은 {@link STYLE_TYPES}의 복합 토큰만 둔다. 값은 칸을 담은 객체다 */
export function checkStyleType({ file, tokens }: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) =>
    STYLE_TYPES.some((type) => type === token.type) && isObject(token.value)
      ? []
      : toViolation({
          file,
          token,
          rule: "style-type",
          detail: `Style은 ${STYLE_TYPES.join(", ")} 복합 토큰(칸을 담은 객체)만 둔다. 지금 $type은 ${JSON.stringify(token.type) ?? "없음"}이다`,
        }),
  );
}

/** Style에 둘 수 있는 DTCG 복합 토큰 타입. 범주(경로의 첫 칸)도 같은 이름이다 */
export const STYLE_TYPES = ["typography"] as const;
