import { describe, expect, it } from "vitest";
import { toTypographyToken } from "./__test__/typography-token.ts";
import { compileClasses } from "./__test__/compile-classes.ts";
import { findRules, findDeclarations } from "./__test__/css-rules.ts";
import { formatTheme, type PublicToken } from "./format-theme.ts";
import { readPublicTokens } from "./read-public-tokens.ts";

const FIXTURE: PublicToken[] = [
  { path: "bg-surface", type: "color", cssVariable: "--gyeol-bg-surface" },
  { path: "fg-default", type: "color", cssVariable: "--gyeol-fg-default" },
  {
    path: "border-default",
    type: "color",
    cssVariable: "--gyeol-border-default",
  },
  {
    path: "outline-focus",
    type: "color",
    cssVariable: "--gyeol-outline-focus",
  },
  { path: "alpha.90", type: "color", cssVariable: "--gyeol-alpha-90" },
  { path: "spacing.4", type: "dimension", cssVariable: "--gyeol-spacing-4" },
  { path: "radius.md", type: "dimension", cssVariable: "--gyeol-radius-md" },
  {
    path: "radius.full",
    type: "dimension",
    cssVariable: "--gyeol-radius-full",
  },
  {
    path: "border.width.default",
    type: "dimension",
    cssVariable: "--gyeol-border-width-default",
  },
  {
    path: "outline.width.focus",
    type: "dimension",
    cssVariable: "--gyeol-outline-width-focus",
  },
  {
    path: "outline.offset.focus",
    type: "dimension",
    cssVariable: "--gyeol-outline-offset-focus",
  },
  {
    path: "motion.duration.fast",
    type: "duration",
    cssVariable: "--gyeol-motion-duration-fast",
  },
  {
    path: "motion.duration.normal",
    type: "duration",
    cssVariable: "--gyeol-motion-duration-normal",
  },
  {
    path: "motion.easing.standard",
    type: "easing",
    cssVariable: "--gyeol-motion-easing-standard",
  },
  {
    path: "font.family.sans",
    type: "fontFamily",
    cssVariable: "--gyeol-font-family-sans",
  },
  {
    path: "font.size.md",
    type: "dimension",
    cssVariable: "--gyeol-font-size-md",
  },
  {
    path: "font.line-height.md",
    type: "dimension",
    cssVariable: "--gyeol-font-line-height-md",
  },
  {
    path: "font.weight.regular",
    type: "fontWeight",
    cssVariable: "--gyeol-font-weight-regular",
  },
  {
    path: "font.letter-spacing.normal",
    type: "dimension",
    cssVariable: "--gyeol-font-letter-spacing-normal",
  },
  toTypographyToken("body.md"),
  toTypographyToken("body.sm"),
  {
    path: "shadow-default",
    type: "color",
    cssVariable: "--gyeol-shadow-default",
  },
  {
    path: "shadow.blur.sm",
    type: "dimension",
    cssVariable: "--gyeol-shadow-blur-sm",
  },
  {
    path: "shadow.raised",
    type: "shadow",
    cssVariable: "--gyeol-shadow-raised",
  },
  { path: "shadow.modal", type: "shadow", cssVariable: "--gyeol-shadow-modal" },
];

/** 모션 토큰을 뺀 FIXTURE. 토큰이 없을 때의 기본값을 볼 때 쓴다 */
const FIXTURE_WITHOUT_MOTION = FIXTURE.filter(
  ({ path }) => !path.startsWith("motion."),
);

/**
 * 실제 공개 토큰이 나와야 할 클래스. docs/architecture.md의 Role 표, "Tailwind 테마"와 ADR-0005를 손으로 옮겼다.
 * 토큰 경로 패턴 → (유틸리티 접두어, 토큰 값을 받는 CSS 속성들) 목록.
 * dropSegments만큼 클래스 이름에서 경로 앞부분(범주)을 뗀다(`spacing.4` → `p-4`, `outline.width.focus` → `outline-focus`).
 * otherDeclarations는 토큰과 상관없이 그 유틸리티가 함께 내는 선언이다
 * Text Style은 CSS 속성 하나가 아니라 크기, 줄 높이, 자간, 굵기를 함께 설정하고, Effect Style은 `--tw-shadow`를 거쳐 box-shadow를 설정하므로 테스트에서 따로 만든다.
 */
const EXPECTED_UTILITIES: {
  pattern: RegExp;
  utilities: [prefix: string, ...properties: string[]][];
  dropSegments?: number;
  otherDeclarations?: Record<string, string>;
}[] = [
  { pattern: /^bg-/, utilities: [["bg", "background-color"]] },
  { pattern: /^fg-/, utilities: [["text", "color"]] },
  {
    pattern: /^border-/,
    utilities: [
      ["border", "border-color"],
      ["divide", "border-color"],
    ],
  },
  {
    pattern: /^outline-/,
    utilities: [["outline", "outline-color"]],
  },
  { pattern: /^alpha\./, utilities: [["bg", "background-color"]] },
  {
    pattern: /^spacing\./,
    utilities: [
      ["p", "padding"],
      ["gap", "gap"],
    ],
    dropSegments: 1,
  },
  {
    pattern: /^radius\./,
    utilities: [["rounded", "border-radius"]],
    dropSegments: 1,
  },
  {
    pattern: /^border\.width\./,
    utilities: [["border", "border-width"]],
    dropSegments: 2,
    otherDeclarations: { "border-style": "var(--tw-border-style)" },
  },
  {
    pattern: /^outline\.width\./,
    utilities: [["outline", "outline-width"]],
    dropSegments: 2,
    otherDeclarations: { "outline-style": "var(--tw-outline-style)" },
  },
  {
    pattern: /^outline\.offset\./,
    utilities: [["outline-offset", "outline-offset"]],
    dropSegments: 2,
  },
  {
    pattern: /^motion\.duration\./,
    utilities: [["duration", "--tw-duration", "transition-duration"]],
    dropSegments: 2,
  },
  {
    pattern: /^motion\.easing\./,
    utilities: [["ease", "--tw-ease", "transition-timing-function"]],
    dropSegments: 2,
  },
  {
    pattern: /^font\.family\./,
    utilities: [["font", "font-family"]],
    dropSegments: 2,
  },
  // Text Style이 가리키는 글자 Primitive는 클래스가 없다
  {
    pattern: /^font\.(size|line-height|weight|letter-spacing)\./,
    utilities: [],
  },
  { pattern: /^typography\./, utilities: [], dropSegments: 1 },
  // 그림자 색과 Effect Style이 가리키는 그림자 Primitive는 클래스가 없다
  { pattern: /^shadow-/, utilities: [] },
  {
    pattern: /^shadow\.(offset-x|offset-y|blur|spread)\./,
    utilities: [],
  },
  { pattern: /^shadow\./, utilities: [], dropSegments: 1 },
];

/** `shadow-<이름>` 클래스가 내는 선언. Tailwind는 값을 `--tw-shadow`에 넣고 inset 그림자, ring과 함께 box-shadow로 겹친다 */
const SHADOW_DECLARATIONS = (cssVariable: string): Record<string, string> => ({
  "--tw-shadow": `var(${cssVariable})`,
  "box-shadow":
    "var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow)",
});

describe(formatTheme.name, () => {
  it("bg Role 토큰은 bg- 클래스의 배경색이 된다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["bg-bg-surface"],
    });

    // then
    expect(findDeclarations({ css, className: "bg-bg-surface" })).toEqual({
      "background-color": "var(--gyeol-bg-surface)",
    });
  });

  it("fg Role 토큰은 text- 클래스의 글자색이 된다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["text-fg-default"],
    });

    // then
    expect(findDeclarations({ css, className: "text-fg-default" })).toEqual({
      color: "var(--gyeol-fg-default)",
    });
  });

  it("Role에 맞지 않는 조합은 클래스가 없다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["text-bg-surface", "bg-fg-default"],
    });

    // then
    expect(
      findDeclarations({ css, className: "text-bg-surface" }),
    ).toBeUndefined();
    expect(
      findDeclarations({ css, className: "bg-fg-default" }),
    ).toBeUndefined();
  });

  it("border Role 토큰은 border-와 divide- 클래스의 테두리색이 된다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["border-border-default", "divide-border-default"],
    });

    // then
    expect(
      findDeclarations({ css, className: "border-border-default" }),
    ).toEqual({ "border-color": "var(--gyeol-border-default)" });
    expect(
      findDeclarations({ css, className: "divide-border-default" }),
    ).toEqual({ "border-color": "var(--gyeol-border-default)" });
  });

  it("border.width 토큰은 테두리 전체, 각 변, divide- 클래스의 두께가 된다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: [
        "border-default",
        "border-x-default",
        "border-t-default",
        "divide-y-default",
      ],
    });

    // then
    expect(findDeclarations({ css, className: "border-default" })).toEqual({
      "border-style": "var(--tw-border-style)",
      "border-width": "var(--gyeol-border-width-default)",
    });
    expect(findDeclarations({ css, className: "border-x-default" })).toEqual({
      "border-inline-style": "var(--tw-border-style)",
      "border-inline-width": "var(--gyeol-border-width-default)",
    });
    expect(findDeclarations({ css, className: "border-t-default" })).toEqual({
      "border-top-style": "var(--tw-border-style)",
      "border-top-width": "var(--gyeol-border-width-default)",
    });
    expect(
      findDeclarations({ css, className: "divide-y-default" }),
    ).toMatchObject({
      "border-top-width":
        "calc(var(--gyeol-border-width-default) * var(--tw-divide-y-reverse))",
    });
  });

  it("border.width 토큰과 border Role 토큰은 서로의 클래스가 되지 않는다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["border-default", "border-border-default"],
    });

    // then
    expect(
      findDeclarations({ css, className: "border-default" }),
    ).not.toHaveProperty("border-color");
    expect(
      findDeclarations({ css, className: "border-border-default" }),
    ).toEqual({ "border-color": "var(--gyeol-border-default)" });
  });

  it("토큰이 없는 이름의 테두리 두께는 클래스가 없다", async () => {
    // given
    const classes = ["border-sm", "border-thin", "border-md", "border-x-thin"];

    // when
    const css = await compileClasses({ theme: formatTheme(FIXTURE), classes });

    // then
    for (const className of classes) {
      expect(findDeclarations({ css, className }), className).toBeUndefined();
    }
  });

  it("outline.width, outline.offset, outline Role 토큰은 포커스 링 클래스가 된다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: [
        "outline-focus",
        "outline-offset-focus",
        "outline-outline-focus",
      ],
    });

    // then
    expect(findDeclarations({ css, className: "outline-focus" })).toEqual({
      "outline-style": "var(--tw-outline-style)",
      "outline-width": "var(--gyeol-outline-width-focus)",
    });
    expect(
      findDeclarations({ css, className: "outline-offset-focus" }),
    ).toEqual({ "outline-offset": "var(--gyeol-outline-offset-focus)" });
    expect(
      findDeclarations({ css, className: "outline-outline-focus" }),
    ).toEqual({ "outline-color": "var(--gyeol-outline-focus)" });
  });

  it("outline Role 토큰은 다른 색 유틸리티의 클래스가 되지 않는다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["bg-outline-focus", "ring-outline-focus"],
    });

    // then
    expect(
      findDeclarations({ css, className: "bg-outline-focus" }),
    ).toBeUndefined();
    expect(
      findDeclarations({ css, className: "ring-outline-focus" }),
    ).toBeUndefined();
  });

  it("alpha 그룹 토큰은 bg- 클래스의 배경색이 된다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["bg-alpha-90", "text-alpha-90"],
    });

    // then
    expect(findDeclarations({ css, className: "bg-alpha-90" })).toEqual({
      "background-color": "var(--gyeol-alpha-90)",
    });
    expect(
      findDeclarations({ css, className: "text-alpha-90" }),
    ).toBeUndefined();
  });

  it("Tailwind 기본 팔레트 색은 클래스가 없다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["bg-red-500", "bg-white", "text-black"],
    });

    // then
    expect(findDeclarations({ css, className: "bg-red-500" })).toBeUndefined();
    expect(findDeclarations({ css, className: "bg-white" })).toBeUndefined();
    expect(findDeclarations({ css, className: "text-black" })).toBeUndefined();
  });

  it("spacing 토큰은 간격 클래스가 된다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["p-4", "gap-4"],
    });

    // then
    expect(findDeclarations({ css, className: "p-4" })).toEqual({
      padding: "var(--gyeol-spacing-4)",
    });
    expect(findDeclarations({ css, className: "gap-4" })).toEqual({
      gap: "var(--gyeol-spacing-4)",
    });
  });

  it("토큰이 없는 간격은 클래스가 없고, 0만 토큰 없이 있다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["p-5", "p-0"],
    });

    // then
    expect(findDeclarations({ css, className: "p-5" })).toBeUndefined();
    expect(findDeclarations({ css, className: "p-0" })).toEqual({
      padding: "0px",
    });
  });

  it("radius 토큰은 모서리 클래스가 되고, 토큰이 없는 모서리는 클래스가 없다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["rounded-md", "rounded-full", "rounded-lg"],
    });

    // then
    expect(findDeclarations({ css, className: "rounded-md" })).toEqual({
      "border-radius": "var(--gyeol-radius-md)",
    });
    expect(findDeclarations({ css, className: "rounded-full" })).toEqual({
      "border-radius": "var(--gyeol-radius-full)",
    });
    expect(findDeclarations({ css, className: "rounded-lg" })).toBeUndefined();
  });

  it("motion.duration 토큰은 duration- 클래스, motion.easing 토큰은 ease- 클래스가 된다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["duration-fast", "ease-standard"],
    });

    // then
    expect(findDeclarations({ css, className: "duration-fast" })).toEqual({
      "--tw-duration": "var(--gyeol-motion-duration-fast)",
      "transition-duration": "var(--gyeol-motion-duration-fast)",
    });
    expect(findDeclarations({ css, className: "ease-standard" })).toEqual({
      "--tw-ease": "var(--gyeol-motion-easing-standard)",
      "transition-timing-function": "var(--gyeol-motion-easing-standard)",
    });
  });

  it("Tailwind 기본 easing과 애니메이션은 클래스가 없다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["ease-in", "ease-out", "ease-in-out", "animate-spin"],
    });

    // then
    for (const className of [
      "ease-in",
      "ease-out",
      "ease-in-out",
      "animate-spin",
    ]) {
      expect(findDeclarations({ css, className }), className).toBeUndefined();
    }
  });

  it("Text Style은 text- 클래스 하나로 크기, 줄 높이, 자간, 굵기를 설정한다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["text-body-md"],
    });

    // then
    expect(findDeclarations({ css, className: "text-body-md" })).toEqual({
      "font-size": "var(--gyeol-typography-body-md-font-size)",
      "line-height":
        "var(--tw-leading, var(--gyeol-typography-body-md-line-height))",
      "letter-spacing":
        "var(--tw-tracking, var(--gyeol-typography-body-md-letter-spacing))",
      "font-weight":
        "var(--tw-font-weight, var(--gyeol-typography-body-md-font-weight))",
    });
  });

  it("Text Style과 글자색 클래스를 함께 쓸 수 있다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["text-body-md", "text-fg-default"],
    });

    // then
    expect(findDeclarations({ css, className: "text-fg-default" })).toEqual({
      color: "var(--gyeol-fg-default)",
    });
    expect(findDeclarations({ css, className: "text-body-md" })).toHaveProperty(
      "font-size",
    );
  });

  it("font.family 토큰은 font- 클래스의 글꼴이 된다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["font-sans"],
    });

    // then
    expect(findDeclarations({ css, className: "font-sans" })).toEqual({
      "font-family": "var(--gyeol-font-family-sans)",
    });
  });

  it("Tailwind 기본 글자 크기, 굵기, 줄 높이, 자간, 글꼴과 Text Style이 가리키는 글자 Primitive는 클래스가 없다", async () => {
    // given
    const classes = [
      "text-sm",
      "font-bold",
      "leading-tight",
      "tracking-tight",
      "font-serif",
      "font-mono",
      "font-regular",
      "leading-md",
      "tracking-normal",
    ];

    // when
    const css = await compileClasses({ theme: formatTheme(FIXTURE), classes });

    // then
    for (const className of classes) {
      expect(findDeclarations({ css, className }), className).toBeUndefined();
    }
  });

  it("Effect Style은 shadow- 클래스의 그림자가 된다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["shadow-raised"],
    });

    // then
    expect(findDeclarations({ css, className: "shadow-raised" })).toEqual(
      SHADOW_DECLARATIONS("--gyeol-shadow-raised"),
    );
  });

  it("Tailwind 기본 그림자, inset 그림자, drop shadow, 글자 그림자와 shadow Role, 그림자 Primitive는 클래스가 없다", async () => {
    // given
    const classes = [
      "shadow-md",
      "shadow-sm",
      "inset-shadow-sm",
      "drop-shadow-md",
      "text-shadow-sm",
      "shadow-shadow-default",
      "bg-shadow-default",
      "shadow-blur-sm",
    ];

    // when
    const css = await compileClasses({ theme: formatTheme(FIXTURE), classes });

    // then
    for (const className of classes) {
      expect(findDeclarations({ css, className }), className).toBeUndefined();
    }
  });

  it("transition 클래스는 기본 시간과 easing으로 motion.duration.normal과 motion.easing.standard를 쓴다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["transition-colors"],
    });

    // then
    expect(
      findDeclarations({ css, className: "transition-colors" }),
    ).toMatchObject({
      "transition-timing-function":
        "var(--tw-ease, var(--gyeol-motion-easing-standard))",
      "transition-duration":
        "var(--tw-duration, var(--gyeol-motion-duration-normal))",
    });
  });

  it("모션 토큰이 없으면 transition의 기본 시간과 easing을 바꾸지 않는다", () => {
    // given, when
    const theme = formatTheme(FIXTURE_WITHOUT_MOTION);

    // then
    expect(theme).not.toContain("--default-transition-duration");
    expect(theme).not.toContain("--default-transition-timing-function");
  });

  it("Preflight가 html에 font.family.sans 글꼴을 적용한다", async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: [],
    });

    // then
    expect(css).toMatch(
      /html,\s*:host \{[^}]*font-family: var\(--gyeol-font-family-sans, /,
    );
  });

  it('dark:는 OS가 dark이고 <html>에 data-color-scheme="light"가 없을 때 켜진다', async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["dark:opacity-80"],
    });

    // then
    const mediaRules = findRules({
      css,
      className: "dark:opacity-80",
    }).filter(({ media }) => media === "(prefers-color-scheme: dark)");
    expect(mediaRules).toEqual([
      {
        media: "(prefers-color-scheme: dark)",
        selector:
          '.dark\\:opacity-80:where(:root:not([data-color-scheme="light"]), :root:not([data-color-scheme="light"]) *)',
        declarations: { opacity: "80%" },
      },
    ]);
  });

  it('dark:는 <html data-color-scheme="dark">이면 OS 설정과 상관없이 켜진다', async () => {
    // given, when
    const css = await compileClasses({
      theme: formatTheme(FIXTURE),
      classes: ["dark:opacity-80"],
    });

    // then
    const attributeRules = findRules({
      css,
      className: "dark:opacity-80",
    }).filter(({ media }) => media === undefined);
    expect(attributeRules).toEqual([
      {
        media: undefined,
        selector:
          '.dark\\:opacity-80:where(:root[data-color-scheme="dark"], :root[data-color-scheme="dark"] *)',
        declarations: { opacity: "80%" },
      },
    ]);
  });

  it("표에 없는 Role이나 범주의 토큰이 있으면 모든 토큰 경로를 담아 실패한다", () => {
    // given, when, then
    expect(() =>
      formatTheme([
        ...FIXTURE,
        {
          path: "brand-card",
          type: "color",
          cssVariable: "--gyeol-brand-card",
        },
        { path: "size.4", type: "dimension", cssVariable: "--gyeol-size-4" },
      ]),
    ).toThrow(/brand-card[\s\S]*size\.4/);
  });

  it("실제 공개 토큰 목록의 모든 토큰이 기대한 클래스로 나온다", async () => {
    // given
    const tokens = await readPublicTokens();
    const expectations = tokens.flatMap((token) => {
      const entry = EXPECTED_UTILITIES.find(({ pattern }) =>
        pattern.test(token.path),
      );
      if (entry === undefined) {
        throw new Error(`${token.path}: 기대할 클래스를 표에 적지 않은 토큰`);
      }
      const name = token.path
        .split(".")
        .slice(entry.dropSegments ?? 0)
        .join("-");
      if (token.type === "shadow") {
        return [
          {
            path: token.path,
            className: `shadow-${name}`,
            declarations: SHADOW_DECLARATIONS(token.cssVariable),
          },
        ];
      }
      if ("cssVariables" in token) {
        const { fontSize, lineHeight, letterSpacing, fontWeight } =
          token.cssVariables;
        return [
          {
            path: token.path,
            className: `text-${name}`,
            declarations: {
              "font-size": `var(${fontSize})`,
              "line-height": `var(--tw-leading, var(${lineHeight}))`,
              "letter-spacing": `var(--tw-tracking, var(${letterSpacing}))`,
              "font-weight": `var(--tw-font-weight, var(${fontWeight}))`,
            },
          },
        ];
      }
      return entry.utilities.map(([prefix, ...properties]) => ({
        path: token.path,
        className: `${prefix}-${name}`,
        declarations: {
          ...entry.otherDeclarations,
          ...Object.fromEntries(
            properties.map((property) => [
              property,
              `var(${token.cssVariable})`,
            ]),
          ),
        },
      }));
    });

    // when
    const css = await compileClasses({
      theme: formatTheme(tokens),
      classes: expectations.map(({ className }) => className),
    });

    // then
    expect(expectations.length).toBeGreaterThan(0);
    for (const { path, className, declarations } of expectations) {
      expect(
        findDeclarations({ css, className }),
        `${path} → ${className}`,
      ).toEqual(declarations);
    }
  });
});
