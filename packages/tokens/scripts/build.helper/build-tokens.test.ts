import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, onTestFinished } from "vitest";
import { buildTokens, type PublicToken } from "./build-tokens.ts";
import {
  FIGMA_TOKEN_FILES,
  TokenValidationError,
} from "@gyeol-ui/figma-export";
import {
  toColorToken,
  toComposedColor,
  toCrossAlias,
  toSameAlias,
  toSrgbColor,
} from "./__test__/token-fixture.ts";

const resolveFixturePath = (name: string): string =>
  fileURLToPath(new URL(`../../fixtures/${name}`, import.meta.url));

/** 규칙을 지키는 가장 작은 토큰. 잘못된 fixture는 이 중 한 파일만 바꿔서 만든다 */
const MINIMAL = {
  primitive: {
    color: {
      white: toColorToken(1, 1, 1),
      black: toColorToken(0, 0, 0),
    },
    spacing: {
      "4": { $type: "number", $value: 16 },
    },
  },
  light: {
    "bg-surface": toCrossAlias("color/white"),
  },
  dark: {
    "bg-surface": toCrossAlias("color/black"),
  },
  /** Style이 없는 Figma에서 플러그인이 내는 Style 파일 */
  style: {},
};

/** MINIMAL의 키 → 토큰 폴더 기준 파일 경로 */
const TOKEN_FILE_PATHS: Record<keyof typeof MINIMAL, string> = {
  primitive: FIGMA_TOKEN_FILES.primitive,
  light: FIGMA_TOKEN_FILES.semantic.light,
  dark: FIGMA_TOKEN_FILES.semantic.dark,
  style: FIGMA_TOKEN_FILES.style,
};

/**
 * 임시 토큰 폴더를 만든다. 넘기지 않은 파일은 MINIMAL의 것을 쓴다.
 * 폴더는 테스트가 끝나면 지운다.
 */
async function createTokensDir(
  files: Partial<Record<keyof typeof MINIMAL, unknown>>,
): Promise<string> {
  const contents = { ...MINIMAL, ...files };
  const tokensDir = await mkdtemp(join(tmpdir(), "gyeol-tokens-"));
  onTestFinished(() => rm(tokensDir, { recursive: true, force: true }));
  for (const key of ["primitive", "light", "dark", "style"] as const) {
    const path = join(tokensDir, TOKEN_FILE_PATHS[key]);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, JSON.stringify(contents[key]));
  }
  return tokensDir;
}

/** MINIMAL에 포커스 링 토큰을 더한 파일들. outline Role 색은 Color Scheme마다 다른 Primitive를 가리킨다 */
const FOCUS_RING = {
  primitive: {
    ...MINIMAL.primitive,
    outline: {
      width: { focus: { $type: "number", $value: 2 } },
      offset: { focus: { $type: "number", $value: 3 } },
    },
  },
  light: { ...MINIMAL.light, "outline-focus": toCrossAlias("color/black") },
  dark: { ...MINIMAL.dark, "outline-focus": toCrossAlias("color/white") },
};

/** 생성된 TS 모듈의 모양. 테스트에서 값을 꺼내 보려고 느슨하게 적는다 */
interface TsModule {
  tokens: Record<string, any>;
  values: Record<"light" | "dark", Record<string, any>>;
}

/** 빌드가 돌려준 TS 소스를 임시 파일로 써서 import한다. 폴더는 테스트가 끝나면 지운다 */
async function importTsModule(ts: string): Promise<TsModule> {
  const dir = await mkdtemp(join(tmpdir(), "gyeol-tokens-ts-"));
  onTestFinished(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "index.ts");
  await writeFile(file, ts);
  return import(file);
}

describe(buildTokens.name, () => {
  describe("Primitive 블록", () => {
    it("Primitive를 :root에 --gyeol- 접두사 CSS 변수로 출력한다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css).toContain(":root {");
      expect(css).toContain("--gyeol-color-white: #ffffff;");
      expect(css).toContain("--gyeol-color-gray-900: #18181b;");
      expect(css).toContain("--gyeol-spacing-4: 16px;");
      expect(css).toContain("--gyeol-radius-md: 6px;");
    });

    it("alpha가 있는 색은 rgba()로 출력한다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css).toContain("--gyeol-color-overlay: rgba(0, 0, 0, 0.5);");
    });

    it("duration은 ms로, easing은 CSS 문자열 그대로 출력한다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css).toContain("--gyeol-motion-duration-fast: 100ms;");
      expect(css).toContain("--gyeol-motion-duration-normal: 200ms;");
      expect(css).toContain(
        "--gyeol-motion-easing-standard: cubic-bezier(0.2, 0, 0, 1);",
      );
      expect(css).toContain("--gyeol-motion-easing-out: ease-out;");
    });
  });

  describe("글자 Primitive", () => {
    it("font.family 뒤에 폴백 스택을 붙인다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css).toContain(
        '--gyeol-font-family-sans: Pretendard, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;',
      );
    });

    it("크기, 줄 높이, 자간은 px로, 굵기는 단위 없는 숫자로 출력한다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css).toContain("--gyeol-font-size-md: 16px;");
      expect(css).toContain("--gyeol-font-line-height-md: 24px;");
      expect(css).toContain("--gyeol-font-letter-spacing-tight: -0.2px;");
      expect(css).toContain("--gyeol-font-weight-bold: 700;");
    });
  });

  describe("Text Style", () => {
    it("필드마다 :root에 Primitive를 가리키는 var() 참조로 펼쳐 출력한다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      const root = css.slice(0, css.indexOf("}"));
      for (const line of [
        "--gyeol-typography-body-md-font-family: var(--gyeol-font-family-sans);",
        "--gyeol-typography-body-md-font-size: var(--gyeol-font-size-md);",
        "--gyeol-typography-body-md-font-weight: var(--gyeol-font-weight-regular);",
        "--gyeol-typography-body-md-line-height: var(--gyeol-font-line-height-md);",
        "--gyeol-typography-body-md-letter-spacing: var(--gyeol-font-letter-spacing-normal);",
        "--gyeol-typography-heading-md-font-weight: var(--gyeol-font-weight-bold);",
      ]) {
        expect(root).toContain(line);
      }
    });
  });

  describe("Effect Style", () => {
    it(":root에 필드마다 var() 참조로 이은 box-shadow 값 하나로 출력하고, 여러 겹은 쉼표로 잇는다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      const root = css.slice(0, css.indexOf("}"));
      expect(root).toContain(
        "--gyeol-shadow-raised: var(--gyeol-shadow-offset-x-none) var(--gyeol-shadow-offset-y-sm) var(--gyeol-shadow-blur-sm) var(--gyeol-shadow-spread-none) var(--gyeol-shadow-default);",
      );
      expect(root).toContain(
        "--gyeol-shadow-modal: var(--gyeol-shadow-offset-x-none) var(--gyeol-shadow-offset-y-sm) var(--gyeol-shadow-blur-sm) var(--gyeol-shadow-spread-none) var(--gyeol-shadow-default), var(--gyeol-shadow-offset-x-none) var(--gyeol-shadow-offset-y-lg) var(--gyeol-shadow-blur-lg) var(--gyeol-shadow-spread-none) var(--gyeol-shadow-default);",
      );
    });

    it("그림자 색(shadow Role)은 :root가 아니라 Color Scheme 블록마다 출력해 Color Scheme을 따른다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      const root = css.slice(0, css.indexOf("}"));
      const light = css.slice(css.indexOf("}"), css.indexOf("@media"));
      const dark = css.slice(css.indexOf("@media"));
      expect(root).not.toContain("--gyeol-shadow-default:");
      expect(light).toContain(
        "--gyeol-shadow-default: color-mix(in srgb, var(--gyeol-color-black) 10%, transparent);",
      );
      expect(dark).toContain(
        "--gyeol-shadow-default: color-mix(in srgb, var(--gyeol-color-black) 40%, transparent);",
      );
    });

    it("공개 토큰 목록에 Effect Style을 타입 shadow로, 그림자 Primitive를 dimension으로 담는다", async () => {
      // given, when
      const { json } = await buildTokens(resolveFixturePath("valid"));

      // then
      const tokens: PublicToken[] = JSON.parse(json);
      expect(tokens).toEqual(
        expect.arrayContaining([
          {
            path: "shadow.raised",
            type: "shadow",
            cssVariable: "--gyeol-shadow-raised",
          },
          {
            path: "shadow.modal",
            type: "shadow",
            cssVariable: "--gyeol-shadow-modal",
          },
          {
            path: "shadow.blur.sm",
            type: "dimension",
            cssVariable: "--gyeol-shadow-blur-sm",
          },
          {
            path: "shadow-default",
            type: "color",
            cssVariable: "--gyeol-shadow-default",
          },
        ]),
      );
    });
  });

  describe("Semantic 블록", () => {
    it("light Semantic을 :root 블록에 color-scheme: light와 var() 참조로 출력한다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css).toContain(
        [
          ":root {",
          "  color-scheme: light;",
          "  --gyeol-bg-surface: var(--gyeol-color-white);",
        ].join("\n"),
      );
      expect(css).toContain(
        "  --gyeol-fg-default: var(--gyeol-color-gray-900);",
      );
    });

    it("dark Semantic을 OS 설정 media query 블록에 color-scheme: dark로 출력한다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css).toContain(
        [
          "@media (prefers-color-scheme: dark) {",
          '  :root:not([data-color-scheme="light"]) {',
          "    color-scheme: dark;",
          "    --gyeol-bg-surface: var(--gyeol-color-gray-900);",
        ].join("\n"),
      );
    });

    it("dark Semantic을 <html>의 data-color-scheme 속성 블록에도 color-scheme: dark로 출력한다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css).toContain(
        [
          ':root[data-color-scheme="dark"] {',
          "  color-scheme: dark;",
          "  --gyeol-bg-surface: var(--gyeol-color-gray-900);",
        ].join("\n"),
      );
    });

    it("Semantic이 다른 Semantic을 가리키면 그 Semantic 변수를 var()로 출력한다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css).toContain("--gyeol-bg-hover: var(--gyeol-bg-surface);");
    });

    it("Composed Color가 Semantic을 가리키면 그 Semantic 변수를 color-mix()로 섞는다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then: light와 dark 블록 세 곳 모두에 나온다
      expect(
        css.match(
          /--gyeol-alpha-90: color-mix\(in srgb, var\(--gyeol-bg-surface\) 90%, transparent\);/g,
        ),
      ).toHaveLength(3);
    });

    it("Composed Color가 Primitive를 가리키면 그 Primitive 변수를 color-mix()로 섞는다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then: dark 블록 두 곳에 나온다
      expect(
        css.match(
          /--gyeol-border-default: color-mix\(in srgb, var\(--gyeol-color-white\) 10%, transparent\);/g,
        ),
      ).toHaveLength(2);
    });

    it("Semantic 블록에는 Primitive 변수를 다시 출력하지 않는다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css.match(/--gyeol-color-white:/g)).toHaveLength(1);
    });

    it("data-color-scheme 속성은 <html>에서만 Color Scheme을 바꾼다", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then: 모든 블록의 selector가 :root로 시작하므로 하위 요소의 속성은 아무 블록에도 맞지 않는다
      const selectors = [...css.matchAll(/^\s*([^\s@/*].*) \{$/gm)].map(
        ([, selector]) => selector,
      );
      expect(selectors).toEqual([
        ":root",
        ":root",
        ':root:not([data-color-scheme="light"])',
        ':root[data-color-scheme="dark"]',
      ]);
    });
  });

  describe("TS tokens", () => {
    it("Semantic, spacing, radius를 camelCase 키의 CSS 변수 참조로 담는다", async () => {
      // when
      const { ts } = await buildTokens(resolveFixturePath("valid"));
      const { tokens } = await importTsModule(ts);

      // then
      expect(tokens.bgSurface).toBe("var(--gyeol-bg-surface)");
      expect(tokens.bgHover).toBe("var(--gyeol-bg-hover)");
      expect(tokens.alpha[90]).toBe("var(--gyeol-alpha-90)");
      expect(tokens.spacing[4]).toBe("var(--gyeol-spacing-4)");
      expect(tokens.radius.md).toBe("var(--gyeol-radius-md)");
      expect(tokens.motion.duration.fast).toBe(
        "var(--gyeol-motion-duration-fast)",
      );
      expect(tokens.motion.easing.standard).toBe(
        "var(--gyeol-motion-easing-standard)",
      );
      expect(tokens.font.size.md).toBe("var(--gyeol-font-size-md)");
      expect(tokens.typography.body.md.lineHeight).toBe(
        "var(--gyeol-typography-body-md-line-height)",
      );
    });

    it("Primitive 색은 담지 않는다", async () => {
      // when
      const { ts } = await buildTokens(resolveFixturePath("valid"));
      const { tokens } = await importTsModule(ts);

      // then
      expect(tokens).not.toHaveProperty("color");
      expect(ts).not.toContain("--gyeol-color-");
    });
  });

  describe("TS values", () => {
    it("Color Scheme마다 Semantic의 실제 색을 담는다", async () => {
      // when
      const { ts } = await buildTokens(resolveFixturePath("valid"));
      const { values } = await importTsModule(ts);

      // then: Semantic → Semantic 참조도 실제 색으로 푼다
      expect(values.light.bgSurface).toBe("#ffffff");
      expect(values.light.bgHover).toBe("#ffffff");
      expect(values.dark.bgSurface).toBe("#18181b");
      expect(values.dark.bgHover).toBe("#18181b");
    });

    it("Composed Color는 원본에 적힌 계산된 색을 rgba()로 담는다", async () => {
      // when
      const { ts } = await buildTokens(resolveFixturePath("valid"));
      const { values } = await importTsModule(ts);

      // then
      expect(values.light.alpha[90]).toBe("rgba(255, 255, 255, 0.9)");
      expect(values.dark.alpha[90]).toBe("rgba(24, 24, 27, 0.9)");
      expect(values.dark.borderDefault).toBe("rgba(255, 255, 255, 0.1)");
    });

    it("spacing과 radius는 values에 넣지 않는다", async () => {
      // when
      const { ts } = await buildTokens(resolveFixturePath("valid"));
      const { values } = await importTsModule(ts);

      // then
      expect(values.light).not.toHaveProperty("spacing");
      expect(values.light).not.toHaveProperty("radius");
    });
  });

  describe("공개 토큰 목록", () => {
    it("Semantic 전부와 색이 아닌 Primitive, Text Style, Effect Style을 담고 Primitive 색은 담지 않는다", async () => {
      // given, when
      const { json } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(JSON.parse(json)).toEqual([
        {
          path: "bg-surface",
          type: "color",
          cssVariable: "--gyeol-bg-surface",
        },
        {
          path: "fg-default",
          type: "color",
          cssVariable: "--gyeol-fg-default",
        },
        {
          path: "border-default",
          type: "color",
          cssVariable: "--gyeol-border-default",
        },
        {
          path: "bg-hover",
          type: "color",
          cssVariable: "--gyeol-bg-hover",
        },
        {
          path: "alpha.90",
          type: "color",
          cssVariable: "--gyeol-alpha-90",
        },
        {
          path: "shadow-default",
          type: "color",
          cssVariable: "--gyeol-shadow-default",
        },
        {
          path: "spacing.4",
          type: "dimension",
          cssVariable: "--gyeol-spacing-4",
        },
        {
          path: "radius.md",
          type: "dimension",
          cssVariable: "--gyeol-radius-md",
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
          path: "motion.easing.out",
          type: "easing",
          cssVariable: "--gyeol-motion-easing-out",
        },
        {
          path: "font.family.sans",
          type: "fontFamily",
          cssVariable: "--gyeol-font-family-sans",
        },
        {
          path: "font.size.sm",
          type: "dimension",
          cssVariable: "--gyeol-font-size-sm",
        },
        {
          path: "font.size.md",
          type: "dimension",
          cssVariable: "--gyeol-font-size-md",
        },
        {
          path: "font.line-height.sm",
          type: "dimension",
          cssVariable: "--gyeol-font-line-height-sm",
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
          path: "font.weight.bold",
          type: "fontWeight",
          cssVariable: "--gyeol-font-weight-bold",
        },
        {
          path: "font.letter-spacing.tight",
          type: "dimension",
          cssVariable: "--gyeol-font-letter-spacing-tight",
        },
        {
          path: "font.letter-spacing.normal",
          type: "dimension",
          cssVariable: "--gyeol-font-letter-spacing-normal",
        },
        {
          path: "shadow.offset-x.none",
          type: "dimension",
          cssVariable: "--gyeol-shadow-offset-x-none",
        },
        {
          path: "shadow.offset-y.sm",
          type: "dimension",
          cssVariable: "--gyeol-shadow-offset-y-sm",
        },
        {
          path: "shadow.offset-y.lg",
          type: "dimension",
          cssVariable: "--gyeol-shadow-offset-y-lg",
        },
        {
          path: "shadow.blur.sm",
          type: "dimension",
          cssVariable: "--gyeol-shadow-blur-sm",
        },
        {
          path: "shadow.blur.lg",
          type: "dimension",
          cssVariable: "--gyeol-shadow-blur-lg",
        },
        {
          path: "shadow.spread.none",
          type: "dimension",
          cssVariable: "--gyeol-shadow-spread-none",
        },
        {
          path: "shadow.raised",
          type: "shadow",
          cssVariable: "--gyeol-shadow-raised",
        },
        {
          path: "shadow.modal",
          type: "shadow",
          cssVariable: "--gyeol-shadow-modal",
        },
        {
          path: "typography.body.md",
          type: "typography",
          cssVariables: {
            fontFamily: "--gyeol-typography-body-md-font-family",
            fontSize: "--gyeol-typography-body-md-font-size",
            fontWeight: "--gyeol-typography-body-md-font-weight",
            lineHeight: "--gyeol-typography-body-md-line-height",
            letterSpacing: "--gyeol-typography-body-md-letter-spacing",
          },
        },
        {
          path: "typography.body.sm",
          type: "typography",
          cssVariables: {
            fontFamily: "--gyeol-typography-body-sm-font-family",
            fontSize: "--gyeol-typography-body-sm-font-size",
            fontWeight: "--gyeol-typography-body-sm-font-weight",
            lineHeight: "--gyeol-typography-body-sm-line-height",
            letterSpacing: "--gyeol-typography-body-sm-letter-spacing",
          },
        },
        {
          path: "typography.heading.md",
          type: "typography",
          cssVariables: {
            fontFamily: "--gyeol-typography-heading-md-font-family",
            fontSize: "--gyeol-typography-heading-md-font-size",
            fontWeight: "--gyeol-typography-heading-md-font-weight",
            lineHeight: "--gyeol-typography-heading-md-line-height",
            letterSpacing: "--gyeol-typography-heading-md-letter-spacing",
          },
        },
      ]);
    });
  });

  describe("포커스 링", () => {
    it("outline.width와 outline.offset을 :root에 px로 출력한다", async () => {
      // given
      const tokensDir = await createTokensDir(FOCUS_RING);

      // when
      const { css } = await buildTokens(tokensDir);

      // then
      expect(css).toContain("--gyeol-outline-width-focus: 2px;");
      expect(css).toContain("--gyeol-outline-offset-focus: 3px;");
    });

    it("outline Role 색을 Color Scheme 블록에 var() 참조로 출력한다", async () => {
      // given
      const tokensDir = await createTokensDir(FOCUS_RING);

      // when
      const { css } = await buildTokens(tokensDir);

      // then
      expect(css).toContain("--gyeol-outline-focus: var(--gyeol-color-black);");
      expect(css).toContain("--gyeol-outline-focus: var(--gyeol-color-white);");
    });

    it("공개 토큰 목록에 outline Role 색과 outline Primitive를 담는다", async () => {
      // given
      const tokensDir = await createTokensDir(FOCUS_RING);

      // when
      const { json } = await buildTokens(tokensDir);

      // then
      expect(JSON.parse(json)).toEqual([
        {
          path: "bg-surface",
          type: "color",
          cssVariable: "--gyeol-bg-surface",
        },
        {
          path: "outline-focus",
          type: "color",
          cssVariable: "--gyeol-outline-focus",
        },
        {
          path: "spacing.4",
          type: "dimension",
          cssVariable: "--gyeol-spacing-4",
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
      ]);
    });
  });

  describe("테두리 두께", () => {
    /** border.width Primitive와 border Role 색을 함께 둔 파일들. 범주 `border`와 Role `border`가 같은 이름이다 */
    const BORDER = {
      primitive: {
        ...MINIMAL.primitive,
        border: { width: { default: { $type: "number", $value: 1 } } },
      },
      light: {
        ...MINIMAL.light,
        "border-default": toCrossAlias("color/black"),
      },
      dark: { ...MINIMAL.dark, "border-default": toCrossAlias("color/white") },
    };

    it("border.width를 :root에 px로 출력하고, border Role 색과 따로 출력한다", async () => {
      // given
      const tokensDir = await createTokensDir(BORDER);

      // when
      const { css } = await buildTokens(tokensDir);

      // then
      expect(css).toContain("--gyeol-border-width-default: 1px;");
      expect(css).toContain(
        "--gyeol-border-default: var(--gyeol-color-black);",
      );
      expect(css).toContain(
        "--gyeol-border-default: var(--gyeol-color-white);",
      );
    });

    it("공개 토큰 목록과 TS tokens에 border.width를 dimension으로 담는다", async () => {
      // given
      const tokensDir = await createTokensDir(BORDER);

      // when
      const { json, ts } = await buildTokens(tokensDir);
      const { tokens } = await importTsModule(ts);

      // then
      expect(JSON.parse(json)).toContainEqual({
        path: "border.width.default",
        type: "dimension",
        cssVariable: "--gyeol-border-width-default",
      });
      expect(tokens.border.width.default).toBe(
        "var(--gyeol-border-width-default)",
      );
      expect(tokens.borderDefault).toBe("var(--gyeol-border-default)");
    });
  });

  describe("토큰 폴더", () => {
    it("실제 토큰 폴더로 빌드가 성공한다", async () => {
      // given
      const tokensDir = fileURLToPath(new URL("../../tokens", import.meta.url));

      // when
      const { css, ts, json } = await buildTokens(tokensDir);
      const { tokens, values } = await importTsModule(ts);
      const publicTokens: PublicToken[] = JSON.parse(json);

      // then: 값은 Figma에서 바뀔 수 있으므로 이름과 모양만 확인한다
      expect(css).toMatch(/--gyeol-color-gray-900: \S+;/);
      expect(css).toMatch(/--gyeol-spacing-4: \d+px;/);
      expect(css).toMatch(/--gyeol-radius-md: \d+px;/);
      expect(css).toMatch(/--gyeol-bg-surface: var\(--gyeol-\S+\);/);
      expect(css).toContain(
        "--gyeol-alpha-90: color-mix(in srgb, var(--gyeol-bg-surface) 90%, transparent);",
      );
      expect(css).toMatch(
        /--gyeol-border-default: color-mix\(in srgb, var\(--gyeol-color-\S+\) \d+%, transparent\);/,
      );
      expect(tokens.fgOnAccent).toBe("var(--gyeol-fg-on-accent)");
      expect(tokens.spacing[4]).toBe("var(--gyeol-spacing-4)");
      expect(tokens.radius.full).toBe("var(--gyeol-radius-full)");
      expect(values.light.bgSurface).toMatch(/^#[0-9a-f]{6}$/);
      expect(values.dark.alpha[90]).toMatch(/^rgba\(\d+, \d+, \d+, 0\.9\)$/);
      expect(publicTokens).toContainEqual({
        path: "fg-on-accent",
        type: "color",
        cssVariable: "--gyeol-fg-on-accent",
      });
      expect(publicTokens).toContainEqual({
        path: "radius.full",
        type: "dimension",
        cssVariable: "--gyeol-radius-full",
      });
      expect(publicTokens.map(({ path }) => path)).not.toContainEqual(
        expect.stringMatching(/^color\./),
      );
    });

    it("토큰 폴더가 없으면 실패한다", async () => {
      // given, when
      const result = buildTokens(resolveFixturePath("does-not-exist"));

      // then
      await expect(result).rejects.toThrow("ENOENT");
    });

    it("Semantic 파일과 Style 파일이 없으면 빠진 파일마다 알린다", async () => {
      // given: Primitive 파일만 있는 토큰 폴더
      const tokensDir = await mkdtemp(join(tmpdir(), "gyeol-tokens-"));
      onTestFinished(() => rm(tokensDir, { recursive: true, force: true }));
      await mkdir(join(tokensDir, "Primitive"));
      await cp(
        resolveFixturePath("valid/Primitive/default.tokens.json"),
        join(tokensDir, "Primitive", "default.tokens.json"),
      );

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          { file: "Semantic/light.tokens.json", rule: "token-files" },
          { file: "Semantic/dark.tokens.json", rule: "token-files" },
          { file: "Style/default.tokens.json", rule: "token-files" },
        ],
      });
    });

    it("다른 collection이나 mode의 파일이 있으면 실패한다", async () => {
      // given: Semantic의 다른 mode와 Component collection
      const tokensDir = await createTokensDir({});
      await writeFile(
        join(tokensDir, "Semantic", "high-contrast.tokens.json"),
        "{}",
      );
      await mkdir(join(tokensDir, "Component"));
      await writeFile(
        join(tokensDir, "Component", "default.tokens.json"),
        "{}",
      );

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: expect.arrayContaining([
          {
            file: "Semantic/high-contrast.tokens.json",
            rule: "token-files",
            detail: expect.any(String),
          },
          {
            file: "Component/default.tokens.json",
            rule: "token-files",
            detail: expect.any(String),
          },
        ]),
      });
    });

    it(".으로 시작하는 파일(.DS_Store 등)은 토큰 파일로 보지 않는다", async () => {
      // given
      const tokensDir = await createTokensDir({});
      await writeFile(join(tokensDir, "Semantic", ".DS_Store"), "");

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).resolves.toHaveProperty("css");
    });

    it("JSON 문법이 틀리면 다른 규칙을 보기 전에 token-json 위반으로 실패한다", async () => {
      // given: dark는 JSON이 아니고, light는 Semantic인데 실제 값이다
      const tokensDir = await createTokensDir({
        light: { "bg-surface": toColorToken(1, 1, 1) },
      });
      await writeFile(join(tokensDir, FIGMA_TOKEN_FILES.semantic.dark), "{");

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/dark.tokens.json",
            rule: "token-json",
            detail: expect.stringMatching(/^JSON을 읽지 못했다/),
          },
        ],
      });
    });
  });

  describe("검증 오류", () => {
    it("여러 파일의 여러 위반을 한 번에 알리고, 메시지에 파일, 토큰 경로, 규칙을 적는다", async () => {
      // given: Primitive에 alias, light에 실제 값
      const tokensDir = await createTokensDir({
        primitive: {
          ...MINIMAL.primitive,
          color: {
            ...MINIMAL.primitive.color,
            ink: toSameAlias("{color.black}"),
          },
        },
        light: { "bg-surface": toColorToken(1, 1, 1) },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(
        [
          "토큰 JSON이 규칙을 2곳에서 어겼다.",
          "  Primitive/default.tokens.json color.ink [primitive-real-value] Primitive는 실제 값만 둔다. alias(color.black)를 쓸 수 없다",
          "  Semantic/light.tokens.json bg-surface [semantic-alias] Semantic은 Primitive나 다른 Semantic을 가리키는 alias나 Composed Color여야 한다",
        ].join("\n"),
      );
    });

    it("파일 자체의 위반은 토큰 경로 없이 적는다", async () => {
      // given
      const tokensDir = await createTokensDir({});
      await rm(join(tokensDir, FIGMA_TOKEN_FILES.semantic.dark));

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(
        [
          "토큰 JSON이 규칙을 1곳에서 어겼다.",
          "  Semantic/dark.tokens.json [token-files] 파일이 없다",
        ].join("\n"),
      );
    });
  });

  describe("검증 규칙", () => {
    it("규칙을 지키는 가장 작은 토큰 폴더는 빌드가 성공한다", async () => {
      // given
      const tokensDir = await createTokensDir({});

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).resolves.toHaveProperty("css");
    });

    it("Primitive에 alias가 있으면 실패한다", async () => {
      // given: 같은 collection 안의 alias와 collection을 넘는 alias(aliasData)
      const tokensDir = await createTokensDir({
        primitive: {
          ...MINIMAL.primitive,
          color: {
            ...MINIMAL.primitive.color,
            ink: toSameAlias("{color.black}"),
            paper: toCrossAlias("bg-surface"),
          },
        },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Primitive/default.tokens.json",
            path: "color.ink",
            rule: "primitive-real-value",
          },
          {
            file: "Primitive/default.tokens.json",
            path: "color.paper",
            rule: "primitive-real-value",
          },
        ],
      });
    });

    it("Primitive에 Composed Color가 있으면 실패한다", async () => {
      // given
      const tokensDir = await createTokensDir({
        primitive: {
          ...MINIMAL.primitive,
          color: {
            ...MINIMAL.primitive.color,
            shade: toComposedColor({
              targetVariableName: "color/black",
              opacity: 50,
            }),
          },
        },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Primitive/default.tokens.json",
            path: "color.shade",
            rule: "primitive-real-value",
          },
        ],
      });
    });

    it("Primitive 색 값 자체의 alpha는 실제 값이므로 허용한다", async () => {
      // given
      const tokensDir = await createTokensDir({
        primitive: {
          ...MINIMAL.primitive,
          color: {
            ...MINIMAL.primitive.color,
            overlay: {
              $type: "color",
              $value: { ...toSrgbColor(0, 0, 0), alpha: 0.5 },
            },
          },
        },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).resolves.toHaveProperty("css");
    });

    it("Semantic 칸이 alias가 아니라 실제 값이면 실패한다", async () => {
      // given
      const tokensDir = await createTokensDir({
        light: { ...MINIMAL.light, "fg-default": toColorToken(0, 0, 0) },
        dark: { ...MINIMAL.dark, "fg-default": toCrossAlias("color/white") },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "fg-default",
            rule: "semantic-alias",
          },
        ],
      });
    });

    it("Semantic의 Composed Color가 투명도 자리에 변수를 걸면 실패한다", async () => {
      // given
      const composed = toComposedColor({
        targetVariableName: "color/black",
        opacity: 50,
      });
      const tokensDir = await createTokensDir({
        light: {
          ...MINIMAL.light,
          "bg-scrim": {
            ...composed,
            $extensions: {
              "com.figma.composedColor": {
                ...composed.$extensions["com.figma.composedColor"],
                opacityArg: {
                  type: "alias",
                  alias: { targetVariableName: "opacity/50" },
                },
              },
            },
          },
        },
        dark: { ...MINIMAL.dark, "bg-scrim": composed },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "bg-scrim",
            rule: "semantic-alias",
          },
        ],
      });
    });

    it("Semantic 타입이 색이 아니면 실패한다", async () => {
      // given: 이름에 fg를 붙인 것은 semantic-role 위반이 섞이지 않게 하려는 것이다
      const fgGap = { $type: "number", $value: "{spacing.4}" };
      const tokensDir = await createTokensDir({
        light: { ...MINIMAL.light, "fg-gap": fgGap },
        dark: { ...MINIMAL.dark, "fg-gap": fgGap },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "fg-gap",
            rule: "semantic-color",
          },
          {
            file: "Semantic/dark.tokens.json",
            path: "fg-gap",
            rule: "semantic-color",
          },
        ],
      });
    });

    it("light와 dark의 Semantic 이름이 다르면 빠진 쪽 파일로 실패한다", async () => {
      // given: fg-default는 light에만, fg-muted는 dark에만 있다
      const tokensDir = await createTokensDir({
        light: { ...MINIMAL.light, "fg-default": toCrossAlias("color/black") },
        dark: { ...MINIMAL.dark, "fg-muted": toCrossAlias("color/white") },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "fg-muted",
            rule: "semantic-names-match",
          },
          {
            file: "Semantic/dark.tokens.json",
            path: "fg-default",
            rule: "semantic-names-match",
          },
        ],
      });
    });

    it("Primitive 경로가 3단계보다 깊으면 실패한다", async () => {
      // given
      const tokensDir = await createTokensDir({
        primitive: {
          ...MINIMAL.primitive,
          color: {
            ...MINIMAL.primitive.color,
            gray: { cool: { "900": toColorToken(0.1, 0.1, 0.1) } },
          },
        },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Primitive/default.tokens.json",
            path: "color.gray.cool.900",
            rule: "path-structure",
          },
        ],
      });
    });

    it("Primitive 토큰이 범주 그룹 밖에 있으면 실패한다", async () => {
      // given
      const tokensDir = await createTokensDir({
        primitive: { ...MINIMAL.primitive, white: toColorToken(1, 1, 1) },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Primitive/default.tokens.json",
            path: "white",
            rule: "path-structure",
          },
        ],
      });
    });

    it("Semantic 그룹이 두 단계면 실패한다", async () => {
      // given
      const alpha = { surface: { "90": toCrossAlias("color/white") } };
      const tokensDir = await createTokensDir({
        light: { ...MINIMAL.light, alpha },
        dark: { ...MINIMAL.dark, alpha },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "alpha.surface.90",
            rule: "path-structure",
          },
          {
            file: "Semantic/dark.tokens.json",
            path: "alpha.surface.90",
            rule: "path-structure",
          },
        ],
      });
    });

    it("Semantic 이름의 첫 조각이 Role 표에 없으면 실패한다", async () => {
      // given: brand-primary는 Role이 없고, background-muted는 bg로 시작하지만 Role이 아니다
      const extra = {
        "brand-primary": toCrossAlias("color/black"),
        "background-muted": toCrossAlias("color/white"),
      };
      const tokensDir = await createTokensDir({
        light: { ...MINIMAL.light, ...extra },
        dark: { ...MINIMAL.dark, ...extra },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "brand-primary",
            rule: "semantic-role",
          },
          {
            file: "Semantic/light.tokens.json",
            path: "background-muted",
            rule: "semantic-role",
          },
          {
            file: "Semantic/dark.tokens.json",
            path: "brand-primary",
            rule: "semantic-role",
          },
          {
            file: "Semantic/dark.tokens.json",
            path: "background-muted",
            rule: "semantic-role",
          },
        ],
      });
    });

    it("Role 표의 모든 Role과 alpha 그룹은 통과한다", async () => {
      // given
      const semantic = {
        "bg-surface": toCrossAlias("color/white"),
        "fg-on-accent": toCrossAlias("color/black"),
        "border-default": toCrossAlias("color/black"),
        "bg-hover": toSameAlias("{bg-surface}"),
        alpha: {
          "90": toComposedColor({
            targetVariableName: "bg-surface",
            opacity: 90,
          }),
        },
      };
      const tokensDir = await createTokensDir({
        light: semantic,
        dark: semantic,
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).resolves.toHaveProperty("css");
    });

    it("경로의 이름 칸이 kebab-case가 아니면 실패한다", async () => {
      // given
      const tokensDir = await createTokensDir({
        primitive: {
          ...MINIMAL.primitive,
          color: {
            ...MINIMAL.primitive.color,
            dark_gray: toColorToken(0.2, 0.2, 0.2),
          },
        },
        light: { ...MINIMAL.light, "fg-Default": toCrossAlias("color/black") },
        dark: { ...MINIMAL.dark, "fg-Default": toCrossAlias("color/white") },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Primitive/default.tokens.json",
            path: "color.dark_gray",
            rule: "kebab-case",
          },
          {
            file: "Semantic/light.tokens.json",
            path: "fg-Default",
            rule: "kebab-case",
          },
          {
            file: "Semantic/dark.tokens.json",
            path: "fg-Default",
            rule: "kebab-case",
          },
        ],
      });
    });

    it("Semantic끼리 CSS 변수 이름이 겹치면 실패한다", async () => {
      // given: MINIMAL의 bg-surface와 bg.surface는 모두 --gyeol-bg-surface가 된다
      const tokens = { bg: { surface: toCrossAlias("color/black") } };
      const tokensDir = await createTokensDir({
        light: { ...MINIMAL.light, ...tokens },
        dark: { ...MINIMAL.dark, ...tokens },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "bg.surface",
            rule: "css-name-unique",
          },
          {
            file: "Semantic/dark.tokens.json",
            path: "bg.surface",
            rule: "css-name-unique",
          },
        ],
      });
    });

    it("Semantic과 Primitive의 CSS 변수 이름이 겹치면 실패한다", async () => {
      // given: color-white는 Primitive color.white와 같은 --gyeol-color-white가 된다.
      // Primitive 범주는 Role이 아니므로 Primitive와 겹치는 Semantic 이름은 semantic-role도 어긴다
      const tokens = { "color-white": toCrossAlias("color/white") };
      const tokensDir = await createTokensDir({
        light: { ...MINIMAL.light, ...tokens },
        dark: { ...MINIMAL.dark, ...tokens },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "color-white",
            rule: "semantic-role",
          },
          {
            file: "Semantic/light.tokens.json",
            path: "color-white",
            rule: "css-name-unique",
          },
          {
            file: "Semantic/dark.tokens.json",
            path: "color-white",
            rule: "semantic-role",
          },
          {
            file: "Semantic/dark.tokens.json",
            path: "color-white",
            rule: "css-name-unique",
          },
        ],
      });
    });

    it("Primitive끼리 CSS 변수 이름이 겹치면 한 번만 알린다", async () => {
      // given
      const tokensDir = await createTokensDir({
        primitive: {
          ...MINIMAL.primitive,
          color: {
            ...MINIMAL.primitive.color,
            gray: { "900": toColorToken(0.1, 0.1, 0.1) },
            "gray-900": toColorToken(0.1, 0.1, 0.1),
          },
        },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Primitive/default.tokens.json",
            path: "color.gray-900",
            rule: "css-name-unique",
          },
        ],
      });
    });

    it("색이 srgb 색 객체가 아니면 실패한다", async () => {
      // given: Primitive의 display-p3와 hex 문자열, Semantic의 Composed Color에 적은 계산된 색
      const bgScrim = toComposedColor({
        targetVariableName: "color/black",
        opacity: 50,
      });
      const tokensDir = await createTokensDir({
        primitive: {
          ...MINIMAL.primitive,
          color: {
            ...MINIMAL.primitive.color,
            red: {
              $type: "color",
              $value: { colorSpace: "display-p3", components: [1, 0, 0] },
            },
            green: { $type: "color", $value: "#00ff00" },
          },
        },
        light: {
          ...MINIMAL.light,
          "bg-scrim": {
            ...bgScrim,
            $value: { ...bgScrim.$value, colorSpace: "hsl" },
          },
        },
        dark: { ...MINIMAL.dark, "bg-scrim": bgScrim },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Primitive/default.tokens.json",
            path: "color.red",
            rule: "color-srgb",
          },
          {
            file: "Primitive/default.tokens.json",
            path: "color.green",
            rule: "color-srgb",
          },
          {
            file: "Semantic/light.tokens.json",
            path: "bg-scrim",
            rule: "color-srgb",
          },
        ],
      });
    });

    it("number가 spacing, radius, outline 밖에 있으면 실패한다", async () => {
      // given
      const tokensDir = await createTokensDir({
        primitive: {
          ...MINIMAL.primitive,
          radius: { md: { $type: "number", $value: 6 } },
          opacity: { "50": { $type: "number", $value: 50 } },
        },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Primitive/default.tokens.json",
            path: "opacity.50",
            rule: "number-category",
          },
        ],
      });
    });

    it("참조 대상이 없으면 실패한다", async () => {
      // given: 없는 토큰, 토큰이 아닌 그룹, Composed Color의 없는 참조 대상
      const tokensDir = await createTokensDir({
        light: {
          ...MINIMAL.light,
          "fg-default": toCrossAlias("color/gray/500"),
          "fg-muted": toCrossAlias("color"),
          "bg-scrim": toComposedColor({
            targetVariableName: "bg-missing",
            opacity: 50,
          }),
        },
        dark: {
          ...MINIMAL.dark,
          "fg-default": toCrossAlias("color/white"),
          "fg-muted": toCrossAlias("color/white"),
          "bg-scrim": toCrossAlias("color/white"),
        },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "fg-default",
            rule: "reference-exists",
          },
          {
            file: "Semantic/light.tokens.json",
            path: "fg-muted",
            rule: "reference-exists",
          },
          {
            file: "Semantic/light.tokens.json",
            path: "bg-scrim",
            rule: "reference-exists",
          },
        ],
      });
    });

    it("Semantic은 다른 Color Scheme 파일의 Semantic을 가리킬 수 없다", async () => {
      // given: bg-accent는 dark에만 있는 토큰이 아니라, light 파일 안에서 찾는다
      const tokensDir = await createTokensDir({
        light: { ...MINIMAL.light, "bg-hover": toSameAlias("{bg-accent}") },
        dark: {
          ...MINIMAL.dark,
          "bg-accent": toCrossAlias("color/white"),
          "bg-hover": toSameAlias("{bg-accent}"),
        },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "bg-hover",
            rule: "reference-exists",
          },
          {
            file: "Semantic/light.tokens.json",
            path: "bg-accent",
            rule: "semantic-names-match",
          },
        ],
      });
    });

    it("참조가 순환하면 실패한다", async () => {
      // given: light에서 fg-default → fg-muted → fg-default, 그리고 Composed Color의 자기 참조
      const tokensDir = await createTokensDir({
        light: {
          ...MINIMAL.light,
          "fg-default": toSameAlias("{fg-muted}"),
          "fg-muted": toSameAlias("{fg-default}"),
          "bg-scrim": toComposedColor({
            targetVariableName: "bg-scrim",
            opacity: 50,
          }),
        },
        dark: {
          ...MINIMAL.dark,
          "fg-default": toCrossAlias("color/white"),
          "fg-muted": toSameAlias("{fg-default}"),
          "bg-scrim": toSameAlias("{bg-surface}"),
        },
      });

      // when
      const result = buildTokens(tokensDir);

      // then
      await expect(result).rejects.toThrow(TokenValidationError);
      await expect(result).rejects.toMatchObject({
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "fg-default",
            rule: "reference-no-cycle",
          },
          {
            file: "Semantic/light.tokens.json",
            path: "bg-scrim",
            rule: "reference-no-cycle",
          },
        ],
      });
    });
  });

  describe("전체 출력", () => {
    it("fixture의 TS 출력 전체", async () => {
      // given, when
      const { ts } = await buildTokens(resolveFixturePath("valid"));

      // then: as const로 값의 리터럴 타입을 남긴다
      expect(ts).toMatchInlineSnapshot(`
        "/**
         * Do not edit directly, this file was auto-generated.
         */

        /** CSS 변수 참조. Semantic 색, 색이 아닌 Primitive(spacing, radius, border, outline, motion, font, shadow), Text Style의 필드, Effect Style을 담는다 */
        export const tokens = {
          bgSurface: "var(--gyeol-bg-surface)",
          fgDefault: "var(--gyeol-fg-default)",
          borderDefault: "var(--gyeol-border-default)",
          bgHover: "var(--gyeol-bg-hover)",
          alpha: {
            90: "var(--gyeol-alpha-90)",
          },
          shadowDefault: "var(--gyeol-shadow-default)",
          spacing: {
            4: "var(--gyeol-spacing-4)",
          },
          radius: {
            md: "var(--gyeol-radius-md)",
          },
          motion: {
            duration: {
              fast: "var(--gyeol-motion-duration-fast)",
              normal: "var(--gyeol-motion-duration-normal)",
            },
            easing: {
              standard: "var(--gyeol-motion-easing-standard)",
              out: "var(--gyeol-motion-easing-out)",
            },
          },
          font: {
            family: {
              sans: "var(--gyeol-font-family-sans)",
            },
            size: {
              sm: "var(--gyeol-font-size-sm)",
              md: "var(--gyeol-font-size-md)",
            },
            lineHeight: {
              sm: "var(--gyeol-font-line-height-sm)",
              md: "var(--gyeol-font-line-height-md)",
            },
            weight: {
              regular: "var(--gyeol-font-weight-regular)",
              bold: "var(--gyeol-font-weight-bold)",
            },
            letterSpacing: {
              tight: "var(--gyeol-font-letter-spacing-tight)",
              normal: "var(--gyeol-font-letter-spacing-normal)",
            },
          },
          shadow: {
            offsetX: {
              none: "var(--gyeol-shadow-offset-x-none)",
            },
            offsetY: {
              sm: "var(--gyeol-shadow-offset-y-sm)",
              lg: "var(--gyeol-shadow-offset-y-lg)",
            },
            blur: {
              sm: "var(--gyeol-shadow-blur-sm)",
              lg: "var(--gyeol-shadow-blur-lg)",
            },
            spread: {
              none: "var(--gyeol-shadow-spread-none)",
            },
            raised: "var(--gyeol-shadow-raised)",
            modal: "var(--gyeol-shadow-modal)",
          },
          typography: {
            body: {
              md: {
                fontFamily: "var(--gyeol-typography-body-md-font-family)",
                fontSize: "var(--gyeol-typography-body-md-font-size)",
                fontWeight: "var(--gyeol-typography-body-md-font-weight)",
                lineHeight: "var(--gyeol-typography-body-md-line-height)",
                letterSpacing: "var(--gyeol-typography-body-md-letter-spacing)",
              },
              sm: {
                fontFamily: "var(--gyeol-typography-body-sm-font-family)",
                fontSize: "var(--gyeol-typography-body-sm-font-size)",
                fontWeight: "var(--gyeol-typography-body-sm-font-weight)",
                lineHeight: "var(--gyeol-typography-body-sm-line-height)",
                letterSpacing: "var(--gyeol-typography-body-sm-letter-spacing)",
              },
            },
            heading: {
              md: {
                fontFamily: "var(--gyeol-typography-heading-md-font-family)",
                fontSize: "var(--gyeol-typography-heading-md-font-size)",
                fontWeight: "var(--gyeol-typography-heading-md-font-weight)",
                lineHeight: "var(--gyeol-typography-heading-md-line-height)",
                letterSpacing: "var(--gyeol-typography-heading-md-letter-spacing)",
              },
            },
          },
        } as const;

        /** Color Scheme별 Semantic의 실제 색. CSS 밖(예: 상태바 색을 브리지로 넘길 때)에서 쓴다 */
        export const values = {
          light: {
            bgSurface: "#ffffff",
            fgDefault: "#18181b",
            borderDefault: "#18181b",
            bgHover: "#ffffff",
            alpha: {
              90: "rgba(255, 255, 255, 0.9)",
            },
            shadowDefault: "rgba(0, 0, 0, 0.1)",
          },
          dark: {
            bgSurface: "#18181b",
            fgDefault: "#ffffff",
            borderDefault: "rgba(255, 255, 255, 0.1)",
            bgHover: "#18181b",
            alpha: {
              90: "rgba(24, 24, 27, 0.9)",
            },
            shadowDefault: "rgba(0, 0, 0, 0.4)",
          },
        } as const;
        "
      `);
    });

    it("fixture의 CSS 출력 전체", async () => {
      // given, when
      const { css } = await buildTokens(resolveFixturePath("valid"));

      // then
      expect(css).toMatchInlineSnapshot(`
        "/**
         * Do not edit directly, this file was auto-generated.
         */

        :root {
          --gyeol-color-white: #ffffff;
          --gyeol-color-gray-900: #18181b;
          --gyeol-color-overlay: rgba(0, 0, 0, 0.5);
          --gyeol-color-black: #000000;
          --gyeol-spacing-4: 16px;
          --gyeol-radius-md: 6px;
          --gyeol-motion-duration-fast: 100ms;
          --gyeol-motion-duration-normal: 200ms;
          --gyeol-motion-easing-standard: cubic-bezier(0.2, 0, 0, 1);
          --gyeol-motion-easing-out: ease-out;
          --gyeol-font-family-sans: Pretendard, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
          --gyeol-font-size-sm: 14px;
          --gyeol-font-size-md: 16px;
          --gyeol-font-line-height-sm: 20px;
          --gyeol-font-line-height-md: 24px;
          --gyeol-font-weight-regular: 400;
          --gyeol-font-weight-bold: 700;
          --gyeol-font-letter-spacing-tight: -0.2px;
          --gyeol-font-letter-spacing-normal: 0px;
          --gyeol-shadow-offset-x-none: 0px;
          --gyeol-shadow-offset-y-sm: 1px;
          --gyeol-shadow-offset-y-lg: 12px;
          --gyeol-shadow-blur-sm: 2px;
          --gyeol-shadow-blur-lg: 32px;
          --gyeol-shadow-spread-none: 0px;
          --gyeol-shadow-raised: var(--gyeol-shadow-offset-x-none) var(--gyeol-shadow-offset-y-sm) var(--gyeol-shadow-blur-sm) var(--gyeol-shadow-spread-none) var(--gyeol-shadow-default);
          --gyeol-shadow-modal: var(--gyeol-shadow-offset-x-none) var(--gyeol-shadow-offset-y-sm) var(--gyeol-shadow-blur-sm) var(--gyeol-shadow-spread-none) var(--gyeol-shadow-default), var(--gyeol-shadow-offset-x-none) var(--gyeol-shadow-offset-y-lg) var(--gyeol-shadow-blur-lg) var(--gyeol-shadow-spread-none) var(--gyeol-shadow-default);
          --gyeol-typography-body-md-font-family: var(--gyeol-font-family-sans);
          --gyeol-typography-body-md-font-size: var(--gyeol-font-size-md);
          --gyeol-typography-body-md-font-weight: var(--gyeol-font-weight-regular);
          --gyeol-typography-body-md-line-height: var(--gyeol-font-line-height-md);
          --gyeol-typography-body-md-letter-spacing: var(--gyeol-font-letter-spacing-normal);
          --gyeol-typography-body-sm-font-family: var(--gyeol-font-family-sans);
          --gyeol-typography-body-sm-font-size: var(--gyeol-font-size-sm);
          --gyeol-typography-body-sm-font-weight: var(--gyeol-font-weight-regular);
          --gyeol-typography-body-sm-line-height: var(--gyeol-font-line-height-sm);
          --gyeol-typography-body-sm-letter-spacing: var(--gyeol-font-letter-spacing-normal);
          --gyeol-typography-heading-md-font-family: var(--gyeol-font-family-sans);
          --gyeol-typography-heading-md-font-size: var(--gyeol-font-size-md);
          --gyeol-typography-heading-md-font-weight: var(--gyeol-font-weight-bold);
          --gyeol-typography-heading-md-line-height: var(--gyeol-font-line-height-md);
          --gyeol-typography-heading-md-letter-spacing: var(--gyeol-font-letter-spacing-tight);
        }

        :root {
          color-scheme: light;
          --gyeol-bg-surface: var(--gyeol-color-white);
          --gyeol-fg-default: var(--gyeol-color-gray-900);
          --gyeol-border-default: var(--gyeol-color-gray-900);
          --gyeol-shadow-default: color-mix(in srgb, var(--gyeol-color-black) 10%, transparent);
          --gyeol-bg-hover: var(--gyeol-bg-surface);
          --gyeol-alpha-90: color-mix(in srgb, var(--gyeol-bg-surface) 90%, transparent);
        }

        @media (prefers-color-scheme: dark) {
          :root:not([data-color-scheme="light"]) {
            color-scheme: dark;
            --gyeol-bg-surface: var(--gyeol-color-gray-900);
            --gyeol-fg-default: var(--gyeol-color-white);
            --gyeol-border-default: color-mix(in srgb, var(--gyeol-color-white) 10%, transparent);
            --gyeol-shadow-default: color-mix(in srgb, var(--gyeol-color-black) 40%, transparent);
            --gyeol-bg-hover: var(--gyeol-bg-surface);
            --gyeol-alpha-90: color-mix(in srgb, var(--gyeol-bg-surface) 90%, transparent);
          }
        }

        :root[data-color-scheme="dark"] {
          color-scheme: dark;
          --gyeol-bg-surface: var(--gyeol-color-gray-900);
          --gyeol-fg-default: var(--gyeol-color-white);
          --gyeol-border-default: color-mix(in srgb, var(--gyeol-color-white) 10%, transparent);
          --gyeol-shadow-default: color-mix(in srgb, var(--gyeol-color-black) 40%, transparent);
          --gyeol-bg-hover: var(--gyeol-bg-surface);
          --gyeol-alpha-90: color-mix(in srgb, var(--gyeol-bg-surface) 90%, transparent);
        }
        "
      `);
    });
  });
});
