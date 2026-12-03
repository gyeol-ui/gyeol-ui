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
    /** theme이 없는 그룹. 기본 설정의 `duration`, 테두리 두께, `outline-w`, `outline-offset` 그룹은 숫자(`duration-150`, `border-2`, `outline-2`)만 받는다 */
    classGroups: BorderWidthClassGroups & {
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
 * // { extend: { theme: { text: ["body-md"], font: [], ease: [], shadow: [] }, classGroups: { duration: [{ duration: [] }], "border-w": [{ border: [] }], …, "outline-w": [{ outline: [] }], "outline-offset": [{ "outline-offset": [] }] } } }
 */
export function toTailwindMergeConfig(
  tokens: readonly PublicToken[],
): TailwindMergeConfig {
  const variables = tokens.flatMap((token) =>
    (toThemeDeclarations(token) ?? []).map((line) => line.split(":")[0] ?? ""),
  );
  const borderWidths = findNames({
    variables,
    namespace: CATEGORY_NAMESPACES["border.width"] ?? "",
  });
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
        ...toBorderWidthClassGroups(borderWidths),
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
 * 테두리 두께 그룹 → 그 그룹의 클래스 접두어. `tailwind-merge`(3.7) 기본 설정의 그룹 이름 그대로다.
 * Tailwind는 `--border-width-*` 하나로 전체, 각 변, `divide-` 클래스를 모두 만들므로(`border-t-default`, `divide-y-default`) 모든 그룹에 같은 토큰 이름을 넣는다.
 * 넣지 않으면 기본 설정이 `border-default`를 테두리 색으로 보고 `border-border-default`와 하나를 지운다.
 */
export const BORDER_WIDTH_CLASS_GROUPS = {
  "border-w": "border",
  "border-w-x": "border-x",
  "border-w-y": "border-y",
  "border-w-s": "border-s",
  "border-w-e": "border-e",
  "border-w-bs": "border-bs",
  "border-w-be": "border-be",
  "border-w-t": "border-t",
  "border-w-r": "border-r",
  "border-w-b": "border-b",
  "border-w-l": "border-l",
  "divide-x": "divide-x",
  "divide-y": "divide-y",
} as const;

/** 테두리 두께 그룹마다 `[{ 접두어: 토큰 이름[] }]`. 예: `"border-w-t": [{ "border-t": ["default"] }]` */
type BorderWidthClassGroups = {
  -readonly [Group in keyof typeof BORDER_WIDTH_CLASS_GROUPS]: [
    Record<(typeof BORDER_WIDTH_CLASS_GROUPS)[Group], string[]>,
  ];
};

/**
 * 모든 테두리 두께 그룹에 같은 토큰 이름 목록을 넣는다.
 * 반환 타입이 {@link BORDER_WIDTH_CLASS_GROUPS}에서 만들어지므로, 표와 이 목록이 어긋나면 타입 검사가 실패한다
 */
function toBorderWidthClassGroups(
  names: readonly string[],
): BorderWidthClassGroups {
  const copyNames = () => [...names];
  return {
    "border-w": [{ border: copyNames() }],
    "border-w-x": [{ "border-x": copyNames() }],
    "border-w-y": [{ "border-y": copyNames() }],
    "border-w-s": [{ "border-s": copyNames() }],
    "border-w-e": [{ "border-e": copyNames() }],
    "border-w-bs": [{ "border-bs": copyNames() }],
    "border-w-be": [{ "border-be": copyNames() }],
    "border-w-t": [{ "border-t": copyNames() }],
    "border-w-r": [{ "border-r": copyNames() }],
    "border-w-b": [{ "border-b": copyNames() }],
    "border-w-l": [{ "border-l": copyNames() }],
    "divide-x": [{ "divide-x": copyNames() }],
    "divide-y": [{ "divide-y": copyNames() }],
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
