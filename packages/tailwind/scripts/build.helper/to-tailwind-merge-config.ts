import {
  CATEGORY_NAMESPACES,
  type PublicToken,
  ROLE_NAMESPACES,
  SHADOW_NAMESPACE,
  toThemeDeclarations,
  TYPOGRAPHY_NAMESPACE,
} from "./format-theme.helper.ts";

/**
 * `tailwind-merge`의 `extendTailwindMerge`에 넘기는 설정 객체. 이 패키지가 `tailwind-merge`에 의존하지 않도록 평범한 객체로 둔다.
 * 값은 클래스 이름에서 접두어(`text-`, `font-`)를 뗀 토큰 이름이다.
 */
export interface TailwindMergeConfig {
  extend: {
    /** `tailwind-merge`의 theme 이름 → 토큰 이름 */
    theme: {
      /** Text Style. `text-body-md`를 색이 아니라 글자 크기 그룹으로 알게 한다 */
      text: string[];
      /** 글꼴. `font-sans`를 글꼴 그룹으로 알게 한다 */
      font: string[];
      /** easing. `ease-standard`를 easing 그룹으로 알게 한다 */
      ease: string[];
      /** Effect Style. `shadow-raised`를 그림자 색이 아니라 그림자 그룹으로 알게 한다 */
      shadow: string[];
    };
    /** theme이 없는 그룹. 기본 설정의 `duration`, `outline-w`, `outline-offset` 그룹은 숫자(`duration-150`, `outline-2`)만 받는다 */
    classGroups: {
      /** duration. `duration-fast duration-slow`에서 뒤만 남게 한다 */
      duration: [{ duration: string[] }];
      /** outline 굵기. `outline-focus`를 outline 색이 아니라 굵기 그룹으로 알게 한다 */
      "outline-w": [{ outline: string[] }];
      /** outline 틈. `outline-offset-focus`를 outline 색이 아니라 틈 그룹으로 알게 한다 */
      "outline-offset": [{ "outline-offset": string[] }];
    };
  };
}

/**
 * 공개 토큰 목록으로 `tailwind-merge` 설정 객체를 만든다.
 * 기본 설정은 토큰 이름(`body-md`, `fast`)을 몰라서, 예를 들어 `text-body-md text-fg-muted`에서 `text-body-md`를 글자색으로 보고 하나를 지운다.
 * 토큰 이름을 알려 주어 이런 오인을 막는다. 이름은 Tailwind 테마와 같은 변환({@link toThemeDeclarations})으로 꺼내므로 테마의 클래스와 어긋나지 않는다.
 * 색 토큰은 기본 설정이 아무 이름이나 색으로 받으므로 넣지 않는다.
 *
 * @example
 * toTailwindMergeConfig([{ path: "typography.body.md", type: "typography", cssVariables: … }])
 * // { extend: { theme: { text: ["body-md"], font: [], ease: [], shadow: [] }, classGroups: { duration: [{ duration: [] }], "outline-w": [{ outline: [] }], "outline-offset": [{ "outline-offset": [] }] } } }
 */
export function toTailwindMergeConfig(
  tokens: readonly PublicToken[],
): TailwindMergeConfig {
  const variables = tokens.flatMap((token) =>
    (toThemeDeclarations(token) ?? []).map((line) => line.split(":")[0] ?? ""),
  );
  return {
    extend: {
      theme: {
        text: findNames({ variables, namespace: TYPOGRAPHY_NAMESPACE }),
        font: findNames({
          variables,
          namespace: CATEGORY_NAMESPACES["font.family"] ?? "",
        }),
        ease: findNames({
          variables,
          namespace: CATEGORY_NAMESPACES["motion.easing"] ?? "",
        }),
        shadow: findNames({ variables, namespace: SHADOW_NAMESPACE }),
      },
      classGroups: {
        duration: [
          {
            duration: findNames({
              variables,
              namespace: CATEGORY_NAMESPACES["motion.duration"] ?? "",
            }),
          },
        ],
        "outline-w": [
          {
            outline: findNames({
              variables,
              namespace: CATEGORY_NAMESPACES["outline.width"] ?? "",
            }),
          },
        ],
        "outline-offset": [
          {
            "outline-offset": findNames({
              variables,
              namespace: CATEGORY_NAMESPACES["outline.offset"] ?? "",
            }),
          },
        ],
      },
    },
  };
}

/**
 * `@theme` 변수 이름 중 `namespace`에 든 것의 이름(접두어를 뗀 것)을 찾는다. 예: `--text-body-md` → `body-md`
 * 보조 변수(`--text-body-md--line-height`)와, 접두어가 겹치는 Role namespace(`--text-color-*`)의 변수는 뺀다.
 */
function findNames({
  variables,
  namespace,
}: {
  variables: readonly string[];
  namespace: string;
}): string[] {
  const prefix = `${namespace}-`;
  const rolePrefixes = Object.values(ROLE_NAMESPACES).flatMap((role) =>
    role === undefined ? [] : [`${role}-`],
  );
  return variables.flatMap((variable) => {
    const name = variable.slice(prefix.length);
    return variable.startsWith(prefix) &&
      !name.includes("--") &&
      !rolePrefixes.some((rolePrefix) => variable.startsWith(rolePrefix))
      ? [name]
      : [];
  });
}
