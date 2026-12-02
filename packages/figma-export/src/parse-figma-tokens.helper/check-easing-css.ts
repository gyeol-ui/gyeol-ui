import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * `easing`은 CSS `transition-timing-function`에 그대로 쓸 수 있는 값이다. 빌드가 문자열을 그대로 출력하기 때문이다.
 * Figma 기본 export는 spring easing을 `spring(…)`으로 내는데, CSS에 없는 함수라 막는다.
 */
export function checkEasingCss({ file, tokens }: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) => {
    if (token.type !== "easing" || isCssEasing(token.value)) return [];
    const springNote =
      typeof token.value === "string" && token.value.startsWith("spring(")
        ? " spring은 CSS에서 쓸 수 없다."
        : "";
    return toViolation({
      file,
      token,
      rule: "easing-css",
      detail: `easing은 CSS에서 쓸 수 있는 cubic-bezier(x1, y1, x2, y2)나 키워드(${CSS_EASING_KEYWORDS.join(", ")})여야 한다.${springNote} 지금은 ${JSON.stringify(token.value)}이다`,
    });
  });
}

/** CSS 키워드이거나, x가 0–1인 `cubic-bezier()`인지. y는 범위가 없다(back 계열은 0–1 밖이다) */
function isCssEasing(value: unknown): boolean {
  if (typeof value !== "string") return false;
  if (CSS_EASING_KEYWORDS.some((keyword) => keyword === value)) return true;
  const args = /^cubic-bezier\(([^()]*)\)$/.exec(value)?.[1]?.split(",");
  if (args?.length !== 4) return false;
  const numbers = args.map((arg) => (arg.trim() === "" ? NaN : Number(arg)));
  if (!numbers.every(Number.isFinite)) return false;
  const [x1 = NaN, , x2 = NaN] = numbers;
  return [x1, x2].every((x) => x >= 0 && x <= 1);
}

const CSS_EASING_KEYWORDS = [
  "linear",
  "ease",
  "ease-in",
  "ease-out",
  "ease-in-out",
] as const;
