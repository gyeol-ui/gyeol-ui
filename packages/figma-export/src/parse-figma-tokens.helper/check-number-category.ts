import { isReference } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/** `number`는 범주(경로의 첫 칸)가 {@link NUMBER_CATEGORIES} 중 하나일 때만 허용한다. 빌드가 이 범주를 보고 px를 붙인다. 참조 문자열은 건너뛴다 */
export function checkNumberCategory({
  file,
  tokens,
}: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) =>
    isReference(token.value) ||
    token.type !== "number" ||
    NUMBER_CATEGORIES.some((category) => token.path[0] === category)
      ? []
      : toViolation({
          file,
          token,
          rule: "number-category",
          detail: `number는 범주가 ${NUMBER_CATEGORIES.join(", ")}일 때만 쓸 수 있다`,
        }),
  );
}

/** 단위 없는 `number`를 px dimension으로 바꿀 수 있는 범주 */
const NUMBER_CATEGORIES = [
  "spacing",
  "radius",
  "border",
  "outline",
  "font",
  "shadow",
] as const;
