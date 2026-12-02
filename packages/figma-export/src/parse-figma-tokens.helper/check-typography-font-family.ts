import { findTypographyReferences } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/** 모든 Text Style의 `fontFamily`는 {@link FONT_FAMILY}를 가리킨다. 글꼴은 하나뿐이고 빌드가 그 뒤에 폴백 스택을 붙인다 */
export function checkTypographyFontFamily({
  file,
  tokens,
}: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) => {
    const { fontFamily } = findTypographyReferences(token);
    return fontFamily === undefined || fontFamily === FONT_FAMILY
      ? []
      : toViolation({
          file,
          token,
          rule: "typography-font-family",
          detail: `fontFamily는 ${FONT_FAMILY}를 가리켜야 한다. 지금은 ${fontFamily}다`,
        });
  });
}

const FONT_FAMILY = "font.family.sans";
