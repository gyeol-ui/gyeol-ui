import { findTypographyReferences } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * 모든 Text Style의 `fontFamily`가 `font.family.sans`를 가리키는지 검사한다.
 * 디자인 시스템의 글꼴은 하나(Pretendard)뿐이라서, 다른 글꼴 토큰을 가리키면 실수다.
 */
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
