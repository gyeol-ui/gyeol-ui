import type { PublicToken } from "./format-theme.helper.ts";

/**
 * `tailwind-merge`의 `extendTailwindMerge`에 넘기는 설정 객체. 이 패키지가 `tailwind-merge`에 의존하지 않도록 평범한 객체로 둔다.
 * 키는 `tailwind-merge`의 theme 이름이고, 값은 클래스 이름에서 접두어(`text-`, `font-`)를 뗀 토큰 이름이다.
 */
export interface TailwindMergeConfig {
  extend: {
    theme: {
      /** Text Style. `text-body-md`를 색이 아니라 글자 크기 그룹으로 알게 한다 */
      text: string[];
      /** 글꼴. `font-sans`를 글꼴 그룹으로 알게 한다 */
      font: string[];
    };
  };
}

/**
 * 공개 토큰 목록으로 `tailwind-merge` 설정 객체를 만든다. Tailwind 테마(`formatTheme`)와 같은 토큰 → 클래스 매핑을 쓴다.
 * 기본 설정은 크기 이름(`sm`, `md`)이 아닌 토큰 이름을 몰라서 `text-body-md`를 색으로 오인하고 `text-fg-*`를 지운다.
 * 색 토큰은 `color` theme이 아무 값이나 받으므로 넣지 않는다.
 *
 * @example
 * toTailwindMergeConfig([{ path: "typography.body.md", type: "typography", cssVariables: … }])
 * // { extend: { theme: { text: ["body-md"], font: [] } } }
 */
export function toTailwindMergeConfig(
  tokens: readonly PublicToken[],
): TailwindMergeConfig {
  return {
    extend: {
      theme: {
        text: findNames({ tokens, category: ["typography"] }),
        font: findNames({ tokens, category: ["font", "family"] }),
      },
    },
  };
}

/** 경로가 `category`로 시작하는 토큰의 나머지 경로를 `-`로 이은 이름을 찾는다. 예: `typography.body.md` → `body-md` */
function findNames({
  tokens,
  category,
}: {
  tokens: readonly PublicToken[];
  category: readonly string[];
}): string[] {
  return tokens.flatMap((token) => {
    const segments = token.path.split(".");
    const rest = segments.slice(category.length);
    return category.every((name, index) => segments[index] === name) &&
      rest.length > 0
      ? [rest.join("-")]
      : [];
  });
}
