import { COLOR_SCHEMES, type ColorScheme } from "../figma-token-files.ts";
import { joinTokenPath } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * 모든 Color Scheme 파일에 같은 Semantic 이름이 있어야 한다.
 * 다른 파일에는 있는데 이 파일에 없는 토큰을, 이 파일의 위반으로 알린다.
 */
export function checkSemanticNamesMatch(
  semantic: Record<ColorScheme, TokenFile>,
): TokenViolation[] {
  return COLOR_SCHEMES.flatMap((colorScheme) => {
    const { file } = semantic[colorScheme];
    const own = toPathSet(semantic[colorScheme]);
    return COLOR_SCHEMES.filter((other) => other !== colorScheme).flatMap(
      (other) =>
        semantic[other].tokens
          .filter((token) => !own.has(joinTokenPath(token)))
          .map((token) =>
            toViolation({
              file,
              token,
              rule: "semantic-names-match",
              detail: `${semantic[other].file}에 있는 Semantic이 이 파일에 없다`,
            }),
          ),
    );
  });
}

/** 파일의 토큰 경로 집합 */
const toPathSet = ({ tokens }: TokenFile): Set<string> =>
  new Set(tokens.map(joinTokenPath));
