import { describe, expect, it } from "vitest";
import {
  expandTypography,
  findTypographyField,
  formatColorMix,
  formatFontFamily,
  formatTsModule,
  hasTokenAtPath,
  mergeTokenGroups,
  toStyleDictionaryGroup,
  toStyleDictionaryToken,
  toShadowToken,
  toStyleDictionaryTokens,
  wrapInColorSchemeBlock,
} from "./build-tokens.helper.ts";
import { parseFigmaTokens } from "@gyeol-ui/figma-export";
import { readFigmaExportFixture } from "./__test__/figma-export-fixture.ts";
import { ALIAS_DATA, COMPOSED_COLOR } from "./__test__/token-fixture.ts";

// Composed Color를 CSS color-mix()로 쓴다
describe(formatColorMix.name, () => {
  it("참조 대상 변수를 불투명도 %만큼 transparent와 섞는다", () => {
    // given, when
    const value = formatColorMix({ variable: "gyeol-bg-surface", opacity: 90 });

    // then
    expect(value).toBe(
      "color-mix(in srgb, var(--gyeol-bg-surface) 90%, transparent)",
    );
  });

  it("%는 32비트 float 오차 없이 소수점 4자리까지 쓴다", () => {
    // given, when: Figma는 12.5를 32비트 float로 저장한다
    const value = formatColorMix({
      variable: "gyeol-color-white",
      opacity: 12.500000476837158,
    });

    // then
    expect(value).toBe(
      "color-mix(in srgb, var(--gyeol-color-white) 12.5%, transparent)",
    );
  });
});

// 변수 줄을 Color Scheme 블록으로 감싼다
describe(wrapInColorSchemeBlock.name, () => {
  it("selector 하나: 블록 맨 앞에 color-scheme 줄을 넣고 들여 쓴다", () => {
    // given, when
    const block = wrapInColorSchemeBlock({
      colorScheme: "light",
      selectors: [":root"],
      variables: "--gyeol-bg-surface: var(--gyeol-color-white);",
    });

    // then
    expect(block).toBe(
      [
        ":root {",
        "  color-scheme: light;",
        "  --gyeol-bg-surface: var(--gyeol-color-white);",
        "}",
        "",
      ].join("\n"),
    );
  });

  it("selector 여럿: 앞의 것이 바깥인 중첩 블록이 되고, 깊이만큼 들여 쓴다", () => {
    // given, when
    const block = wrapInColorSchemeBlock({
      colorScheme: "dark",
      selectors: [
        "@media (prefers-color-scheme: dark)",
        ':root:not([data-color-scheme="light"])',
      ],
      variables: "--gyeol-bg-surface: var(--gyeol-color-gray-900);",
    });

    // then
    expect(block).toBe(
      [
        "@media (prefers-color-scheme: dark) {",
        '  :root:not([data-color-scheme="light"]) {',
        "    color-scheme: dark;",
        "    --gyeol-bg-surface: var(--gyeol-color-gray-900);",
        "  }",
        "}",
        "",
      ].join("\n"),
    );
  });

  it("변수 줄이 여럿이면 줄마다 들여 쓴다", () => {
    // given, when
    const block = wrapInColorSchemeBlock({
      colorScheme: "dark",
      selectors: [':root[data-color-scheme="dark"]'],
      variables: [
        "--gyeol-bg-surface: var(--gyeol-color-gray-900);",
        "--gyeol-ring-offset: var(--gyeol-bg-surface);",
      ].join("\n"),
    });

    // then
    expect(block).toBe(
      [
        ':root[data-color-scheme="dark"] {',
        "  color-scheme: dark;",
        "  --gyeol-bg-surface: var(--gyeol-color-gray-900);",
        "  --gyeol-ring-offset: var(--gyeol-bg-surface);",
        "}",
        "",
      ].join("\n"),
    );
  });
});

// 토큰 목록을 TS 소스로 쓴다
describe(formatTsModule.name, () => {
  it("경로를 camelCase 키의 중첩 객체로 쓰고 as const를 붙인다", () => {
    // given, when
    const ts = formatTsModule({
      tokens: [
        { path: ["bg-surface"], value: "var(--gyeol-bg-surface)" },
        { path: ["alpha", "90"], value: "var(--gyeol-alpha-90)" },
        { path: ["spacing", "4"], value: "var(--gyeol-spacing-4)" },
      ],
      values: {
        light: [{ path: ["bg-surface"], value: "#ffffff" }],
        dark: [{ path: ["bg-surface"], value: "#18181b" }],
      },
    });

    // then
    expect(ts).toBe(
      [
        "/**",
        " * Do not edit directly, this file was auto-generated.",
        " */",
        "",
        "/** CSS 변수 참조. Semantic 색, 색이 아닌 Primitive(spacing, radius, outline, motion, font, shadow), Text Style의 필드, Effect Style을 담는다 */",
        "export const tokens = {",
        '  bgSurface: "var(--gyeol-bg-surface)",',
        "  alpha: {",
        '    90: "var(--gyeol-alpha-90)",',
        "  },",
        "  spacing: {",
        '    4: "var(--gyeol-spacing-4)",',
        "  },",
        "} as const;",
        "",
        "/** Color Scheme별 Semantic의 실제 색. CSS 밖(예: 상태바 색을 브리지로 넘길 때)에서 쓴다 */",
        "export const values = {",
        "  light: {",
        '    bgSurface: "#ffffff",',
        "  },",
        "  dark: {",
        '    bgSurface: "#18181b",',
        "  },",
        "} as const;",
        "",
      ].join("\n"),
    );
  });
});

// DTCG 그룹에서 경로에 토큰이 있는지 본다
describe(hasTokenAtPath.name, () => {
  it("경로 끝이 $value가 있는 객체면 true다", () => {
    // given, when
    const found = hasTokenAtPath({
      group: { alpha: { "90": { $value: "{bg-surface}" } } },
      path: ["alpha", "90"],
    });

    // then
    expect(found).toBe(true);
  });

  it("경로 끝이 그룹이거나 경로가 없으면 false다", () => {
    // given
    const semantic = { alpha: { "90": { $value: "{bg-surface}" } } };

    // when
    const group = hasTokenAtPath({ group: semantic, path: ["alpha"] });
    const missing = hasTokenAtPath({
      group: semantic,
      path: ["color", "white"],
    });

    // then
    expect(group).toBe(false);
    expect(missing).toBe(false);
  });
});

// 두 DTCG 그룹을 깊게 합친다
describe(mergeTokenGroups.name, () => {
  it("같은 이름의 그룹은 안쪽을 합친다", () => {
    // given, when
    const merged = mergeTokenGroups({
      base: {
        alpha: { white: { $value: "W" } },
        spacing: { "4": { $value: 16 } },
      },
      override: { alpha: { "90": { $value: "{bg-surface}" } } },
    });

    // then
    expect(merged).toEqual({
      alpha: { white: { $value: "W" }, "90": { $value: "{bg-surface}" } },
      spacing: { "4": { $value: 16 } },
    });
  });

  it("같은 이름에 토큰이 오면 override의 토큰을 쓴다", () => {
    // given, when
    const merged = mergeTokenGroups({
      base: { "bg-surface": { $value: "A" } },
      override: { "bg-surface": { $value: "B" } },
    });

    // then
    expect(merged).toEqual({ "bg-surface": { $value: "B" } });
  });
});

describe(toStyleDictionaryTokens.name, () => {
  it("collection을 넘는 alias를 참조로, number를 px로 바꾸고, 색을 4자리로 반올림한다", async () => {
    // given
    const collections = parseFigmaTokens(await readFigmaExportFixture());

    // when
    const tokens = toStyleDictionaryTokens(collections);

    // then
    expect(tokens.primitive).toMatchObject({
      color: {
        gray: {
          "50": {
            $type: "color",
            $value: {
              colorSpace: "srgb",
              components: [0.9804, 0.9804, 0.9804],
              alpha: 1,
            },
          },
        },
      },
      spacing: {
        "4": { $type: "dimension", $value: { value: 16, unit: "px" } },
      },
      radius: {
        full: { $type: "dimension", $value: { value: 9999, unit: "px" } },
      },
    });
    expect(tokens.semantic.dark).toMatchObject({
      "bg-surface": { $type: "color", $value: "{color.gray.950}" },
      "ring-offset": { $type: "color", $value: "{bg-surface}" },
    });
  });

  it("Composed Color는 계산한 색을 반올림하고 참조 대상과 투명도를 그대로 둔다", async () => {
    // given
    const collections = parseFigmaTokens(await readFigmaExportFixture());

    // when
    const { semantic } = toStyleDictionaryTokens(collections);

    // then
    expect(semantic.dark["border-default"]).toMatchObject({
      $value: { colorSpace: "srgb", components: [1, 1, 1], alpha: 0.1 },
      $extensions: {
        "com.figma.composedColor": {
          colorArg: { alias: { targetVariableName: "color/white" } },
          opacityArg: { type: "number", value: 10 },
        },
      },
    });
  });
});

// 토큰 하나를 Style Dictionary 입력으로 바꾼다
describe(toStyleDictionaryToken.name, () => {
  it("collection을 넘는 alias는 $value를 참조 문자열로 바꾼다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "color",
      $value: {
        colorSpace: "srgb",
        components: [0.03530000150203705, 0.03530000150203705, 0.0430999994],
        alpha: 1,
        hex: "#09090B",
      },
      $extensions: { "com.figma.aliasData": ALIAS_DATA },
    });

    // then
    expect(token).toEqual({
      $type: "color",
      $value: "{color.gray.950}",
      $extensions: { "com.figma.aliasData": ALIAS_DATA },
    });
  });

  it("duration은 ms를 붙인 CSS 문자열로 바꾼다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "duration",
      $value: { value: 100, unit: "ms" },
    });

    // then
    expect(token).toEqual({ $type: "duration", $value: "100ms" });
  });

  it("duration의 32비트 float 오차는 소수점 4자리로 반올림해 지운다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "duration",
      $value: { value: 300.0000119, unit: "ms" },
    });

    // then
    expect(token).toEqual({ $type: "duration", $value: "300ms" });
  });

  it("easing은 그대로 둔다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "easing",
      $value: "cubic-bezier(0.2, 0, 0, 1)",
    });

    // then
    expect(token).toEqual({
      $type: "easing",
      $value: "cubic-bezier(0.2, 0, 0, 1)",
    });
  });

  it("number는 px dimension으로 바꾼다", () => {
    // given, when
    const token = toStyleDictionaryToken({ $type: "number", $value: 16 });

    // then
    expect(token).toEqual({
      $type: "dimension",
      $value: { value: 16, unit: "px" },
    });
  });

  it("실제 색은 components와 alpha를 소수점 4자리로 반올림하고 hex를 뺀다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "color",
      $value: {
        colorSpace: "srgb",
        components: [0.980400025844574, 0.980400025844574, 0.9607999920845032],
        alpha: 1,
        hex: "#FAFAFA",
      },
    });

    // then
    expect(token).toEqual({
      $type: "color",
      $value: {
        colorSpace: "srgb",
        components: [0.9804, 0.9804, 0.9608],
        alpha: 1,
      },
    });
  });

  it("Composed Color는 계산한 색을 반올림하고 com.figma.composedColor를 그대로 둔다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "color",
      $value: {
        colorSpace: "srgb",
        components: [1, 1, 1],
        alpha: 0.8999999761581421,
        hex: "#FFFFFF",
      },
      $extensions: { "com.figma.composedColor": COMPOSED_COLOR },
    });

    // then
    expect(token).toEqual({
      $type: "color",
      $value: { colorSpace: "srgb", components: [1, 1, 1], alpha: 0.9 },
      $extensions: { "com.figma.composedColor": COMPOSED_COLOR },
    });
  });

  it("같은 collection 안의 alias는 그대로 둔다", () => {
    // given, when
    const token = toStyleDictionaryToken({
      $type: "color",
      $value: "{bg-surface}",
    });

    // then
    expect(token).toEqual({ $type: "color", $value: "{bg-surface}" });
  });
});

// collection 하나를 Style Dictionary 입력으로 바꾼다
describe(toStyleDictionaryGroup.name, () => {
  it("그룹 구조를 지키며 토큰마다 바꾸고, 루트의 $extensions는 뺀다", () => {
    // given, when
    const group = toStyleDictionaryGroup({
      spacing: { "4": { $type: "number", $value: 16 } },
      radius: { md: { $type: "number", $value: 6 } },
      $extensions: { "com.figma.modeName": "default" },
    });

    // then
    expect(group).toEqual({
      spacing: {
        "4": { $type: "dimension", $value: { value: 16, unit: "px" } },
      },
      radius: {
        md: { $type: "dimension", $value: { value: 6, unit: "px" } },
      },
    });
  });
});

// 글꼴 이름을 font-family 값으로 쓴다
describe(formatFontFamily.name, () => {
  it("글꼴 이름 뒤에 폴백 스택을 붙인다", () => {
    // given, when
    const family = formatFontFamily("Pretendard");

    // then
    expect(family).toBe(
      'Pretendard, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif',
    );
  });

  it("공백이 있는 글꼴 이름은 큰따옴표로 감싼다", () => {
    // given, when
    const family = formatFontFamily("Noto Sans");

    // then
    expect(family).toMatch(/^"Noto Sans", system-ui, /);
  });
});

// 글자 Primitive를 범주에 맞는 타입으로 바꾼다
describe(`${toStyleDictionaryToken.name}의 글자 Primitive`, () => {
  it("font.weight의 number는 단위 없는 fontWeight로 둔다", () => {
    // given, when
    const token = toStyleDictionaryToken(
      { $type: "number", $value: 600 },
      { path: ["font", "weight", "semibold"] },
    );

    // then
    expect(token).toEqual({ $type: "fontWeight", $value: 600 });
  });

  it("다른 font 범주의 number는 px dimension으로 바꾼다", () => {
    // given, when
    const token = toStyleDictionaryToken(
      { $type: "number", $value: -0.2 },
      { path: ["font", "letter-spacing", "tight"] },
    );

    // then
    expect(token).toEqual({
      $type: "dimension",
      $value: { value: -0.2, unit: "px" },
    });
  });

  it("string(글꼴 이름)은 폴백 스택을 붙인 fontFamily로 바꾼다", () => {
    // given, when
    const token = toStyleDictionaryToken(
      { $type: "string", $value: "Pretendard" },
      { path: ["font", "family", "sans"] },
    );

    // then
    expect(token).toEqual({
      $type: "fontFamily",
      $value:
        'Pretendard, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif',
    });
  });
});

// Text Style을 필드마다 토큰 하나로 펼친다
describe(expandTypography.name, () => {
  it("필드마다 kebab-case 이름의 참조 토큰을 만들고 $extensions에 필드 이름을 적는다", () => {
    // given, when
    const group = expandTypography({
      $type: "typography",
      $value: {
        fontFamily: "{font.family.sans}",
        fontSize: "{font.size.md}",
        fontWeight: "{font.weight.regular}",
        lineHeight: "{font.line-height.md}",
        letterSpacing: "{font.letter-spacing.normal}",
      },
    });

    // then
    expect(group).toEqual({
      "font-family": {
        $type: "fontFamily",
        $value: "{font.family.sans}",
        $extensions: { "gyeol.typographyField": "fontFamily" },
      },
      "font-size": {
        $type: "dimension",
        $value: "{font.size.md}",
        $extensions: { "gyeol.typographyField": "fontSize" },
      },
      "font-weight": {
        $type: "fontWeight",
        $value: "{font.weight.regular}",
        $extensions: { "gyeol.typographyField": "fontWeight" },
      },
      "line-height": {
        $type: "dimension",
        $value: "{font.line-height.md}",
        $extensions: { "gyeol.typographyField": "lineHeight" },
      },
      "letter-spacing": {
        $type: "dimension",
        $value: "{font.letter-spacing.normal}",
        $extensions: { "gyeol.typographyField": "letterSpacing" },
      },
    });
  });
});

// 펼친 필드 토큰에서 필드 이름을 찾는다
/** Effect Style 한 겹. offsetY와 blur는 `size` 단계를 가리킨다 */
const layer = (size: string) => ({
  color: "{shadow-default}",
  offsetX: "{shadow.offset-x.none}",
  offsetY: `{shadow.offset-y.${size}}`,
  blur: `{shadow.blur.${size}}`,
  spread: "{shadow.spread.none}",
});

describe(toShadowToken.name, () => {
  it("한 겹 그림자를 box-shadow 순서(offsetX offsetY blur spread color)의 참조 문자열로 바꾼다", () => {
    // given, when
    const token = toShadowToken({ $type: "shadow", $value: layer("sm") });

    // then
    expect(token).toEqual({
      $type: "shadow",
      $value:
        "{shadow.offset-x.none} {shadow.offset-y.sm} {shadow.blur.sm} {shadow.spread.none} {shadow-default}",
    });
  });

  it("여러 겹 그림자는 겹의 순서대로 쉼표로 잇는다", () => {
    // given, when
    const token = toShadowToken({
      $type: "shadow",
      $value: [layer("sm"), layer("lg")],
    });

    // then
    expect(token.$value).toBe(
      "{shadow.offset-x.none} {shadow.offset-y.sm} {shadow.blur.sm} {shadow.spread.none} {shadow-default}, {shadow.offset-x.none} {shadow.offset-y.lg} {shadow.blur.lg} {shadow.spread.none} {shadow-default}",
    );
  });
});

describe(findTypographyField.name, () => {
  it("필드 토큰의 $extensions에서 필드 이름을 돌려준다", () => {
    // given, when
    const field = findTypographyField({
      "gyeol.typographyField": "lineHeight",
    });

    // then
    expect(field).toBe("lineHeight");
  });

  it("필드 토큰이 아니면 undefined다", () => {
    // given, when
    const fields = [
      findTypographyField(undefined),
      findTypographyField({ "com.figma.variableId": "VariableID:1:1" }),
      findTypographyField({ "gyeol.typographyField": "paragraphSpacing" }),
    ];

    // then
    expect(fields).toEqual([undefined, undefined, undefined]);
  });
});

describe(`${toStyleDictionaryGroup.name}의 Text Style`, () => {
  it("typography 토큰을 필드 그룹으로 펼친다", () => {
    // given, when
    const group = toStyleDictionaryGroup({
      typography: {
        body: {
          md: {
            $type: "typography",
            $value: {
              fontFamily: "{font.family.sans}",
              fontSize: "{font.size.md}",
              fontWeight: "{font.weight.regular}",
              lineHeight: "{font.line-height.md}",
              letterSpacing: "{font.letter-spacing.normal}",
            },
          },
        },
      },
    });

    // then
    expect(group).toEqual({
      typography: {
        body: {
          md: {
            "font-family": expect.objectContaining({
              $value: "{font.family.sans}",
            }),
            "font-size": expect.objectContaining({ $value: "{font.size.md}" }),
            "font-weight": expect.objectContaining({
              $value: "{font.weight.regular}",
            }),
            "line-height": expect.objectContaining({
              $value: "{font.line-height.md}",
            }),
            "letter-spacing": expect.objectContaining({
              $value: "{font.letter-spacing.normal}",
            }),
          },
        },
      },
    });
  });
});
