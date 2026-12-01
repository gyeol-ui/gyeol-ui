import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** 경로의 모든 이름 칸은 kebab-case다 */
export function checkKebabCase({ file, tokens }: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) => {
    const invalid = token.path.filter((name) => !KEBAB_CASE.test(name));
    return invalid.length === 0
      ? []
      : toViolation({
          file,
          token,
          rule: "kebab-case",
          detail: `경로의 이름 칸은 kebab-case(소문자, 숫자, -)여야 한다: ${invalid.join(", ")}`,
        });
  });
}
