import { describe, expect, it } from "vitest";
import {
  FIGMA_TOKEN_FILES,
  parseFigmaTokens,
  safeParseFigmaTokens,
  TokenValidationError,
  type FigmaTokenFiles,
} from "./index.ts";
import { readFigmaExportFixture } from "../__test__/figma-export-fixture.ts";
import { editTokenFile } from "../__test__/edit-token-file.ts";
import { toComposedColor } from "./__test__/token-fixture.ts";

describe(parseFigmaTokens.name, () => {
  it("Figma 기본 export 세 파일과 빈 Style 파일을 넣으면 검증을 통과하고 파일마다 JSON을 돌려준다", async () => {
    // given
    const files = await readFigmaExportFixture();

    // when
    const collections = parseFigmaTokens(files);

    // then
    expect(collections.primitive).toHaveProperty(["color", "gray", "950"]);
    expect(collections.semantic.light).toHaveProperty(["alpha", "90"]);
    expect(collections.semantic.dark).toHaveProperty(["border-default"]);
  });

  it("파일이 네 개가 아니면 다른 규칙을 보기 전에 TokenValidationError를 던진다", async () => {
    // given: dark가 빠지고, 내용이 JSON이 아닌 다른 mode가 있다
    const { [FIGMA_TOKEN_FILES.semantic.dark]: _dark, ...files } =
      await readFigmaExportFixture();
    const input: FigmaTokenFiles = {
      ...files,
      "Semantic/high-contrast.tokens.json": "not json",
    };

    // when
    const parse = () => parseFigmaTokens(input);

    // then
    expect(parse).toThrow(TokenValidationError);
    expect(parse).toThrow(
      expect.objectContaining({ name: "TokenValidationError" }),
    );
    expect(parse).toThrow(
      [
        "토큰 JSON이 규칙을 2곳에서 어겼다.",
        "  Semantic/dark.tokens.json [token-files] 파일이 없다",
        "  Semantic/high-contrast.tokens.json [token-files] 토큰 폴더에는 Primitive/default.tokens.json, Semantic/light.tokens.json, Semantic/dark.tokens.json, Style/default.tokens.json만 둔다",
      ].join("\n"),
    );
  });
  it("JSON이 아니거나 최상위가 객체가 아닌 파일을 모두 모아 다른 규칙을 보기 전에 TokenValidationError를 던진다", async () => {
    // given
    const files = await readFigmaExportFixture();
    const input: FigmaTokenFiles = {
      ...files,
      [FIGMA_TOKEN_FILES.primitive]: "[]",
      [FIGMA_TOKEN_FILES.semantic.dark]: "<<<<<<< HEAD",
    };

    // when
    const parse = () => parseFigmaTokens(input);

    // then
    expect(parse).toThrow(TokenValidationError);
    expect(parse).toThrow(
      /^토큰 JSON이 규칙을 2곳에서 어겼다\.\n {2}Primitive\/default\.tokens\.json \[token-json\] 최상위가 객체가 아니다\n {2}Semantic\/dark\.tokens\.json \[token-json\] JSON을 읽지 못했다: /,
    );
  });

  it("Primitive의 motion.duration과 motion.easing 토큰을 받는다", async () => {
    // given: Figma 기본 export가 TIMING, EASING 변수를 내는 모양이다
    const files = editTokenFile({
      files: await readFigmaExportFixture(),
      file: FIGMA_TOKEN_FILES.primitive,
      edit: (json) => {
        json.motion = {
          duration: {
            fast: { $type: "duration", $value: { value: 100, unit: "ms" } },
          },
          easing: {
            standard: { $type: "easing", $value: "cubic-bezier(0.2, 0, 0, 1)" },
          },
        };
      },
    });

    // when
    const result = safeParseFigmaTokens(files);

    // then
    expect(result.ok).toBe(true);
  });

  it("spring easing과 motion.duration 밖의 duration을 알린다", async () => {
    // given
    const files = editTokenFile({
      files: await readFigmaExportFixture(),
      file: FIGMA_TOKEN_FILES.primitive,
      edit: (json) => {
        json.motion = {
          easing: {
            bouncy: { $type: "easing", $value: "spring(100, 16, 1)" },
          },
        };
        json.spacing.fast = {
          $type: "duration",
          $value: { value: 100, unit: "ms" },
        };
      },
    });

    // when
    const result = safeParseFigmaTokens(files);

    // then
    if (result.ok) expect.fail("위반이 있어야 한다");
    expect(result.violations.map(({ path, rule }) => ({ path, rule }))).toEqual(
      [
        { path: "spacing.fast", rule: "primitive-type" },
        { path: "motion.easing.bouncy", rule: "easing-css" },
      ],
    );
  });
});

describe(`${parseFigmaTokens.name}의 Text Style`, () => {
  /** Figma 기본 export가 글자 변수를 내는 모양의 Primitive `font` 범주 */
  const FONT = {
    family: { sans: { $type: "string", $value: "Pretendard" } },
    size: { md: { $type: "number", $value: 16 } },
    "line-height": { md: { $type: "number", $value: 24 } },
    weight: { regular: { $type: "number", $value: 400 } },
    "letter-spacing": { normal: { $type: "number", $value: 0 } },
  };

  /** `body/md` Text Style. 필드는 모두 Primitive `font`를 가리킨다 */
  const BODY_MD = {
    $type: "typography",
    $value: {
      fontFamily: "{font.family.sans}",
      fontSize: "{font.size.md}",
      fontWeight: "{font.weight.regular}",
      lineHeight: "{font.line-height.md}",
      letterSpacing: "{font.letter-spacing.normal}",
    },
  };

  /** 기본 export fixture에 `font` Primitive와, `style`을 내용으로 하는 Style 파일을 더한다 */
  async function addTextStyle(
    style: Record<string, unknown>,
  ): Promise<FigmaTokenFiles> {
    const files = editTokenFile({
      files: await readFigmaExportFixture(),
      file: FIGMA_TOKEN_FILES.primitive,
      edit: (json) => {
        json.font = FONT;
      },
    });
    return { ...files, [FIGMA_TOKEN_FILES.style]: JSON.stringify(style) };
  }

  it("Style 파일이 있으면 Style을 typography 복합 토큰 그대로 돌려준다", async () => {
    // given
    const files = await addTextStyle({ typography: { body: { md: BODY_MD } } });

    // when
    const collections = parseFigmaTokens(files);

    // then
    expect(collections.style).toEqual({
      typography: { body: { md: BODY_MD } },
    });
  });

  it("Style 파일이 없으면 다른 규칙을 보기 전에 TokenValidationError를 던진다", async () => {
    // given: 기본 export 세 파일만 있다
    const { [FIGMA_TOKEN_FILES.style]: _style, ...files } =
      await readFigmaExportFixture();

    // when
    const parse = () => parseFigmaTokens(files);

    // then
    expect(parse).toThrow(
      [
        "토큰 JSON이 규칙을 1곳에서 어겼다.",
        "  Style/default.tokens.json [token-files] 파일이 없다",
      ].join("\n"),
    );
  });

  it("참조가 아닌 필드, 빠진 필드, 다른 글꼴을 가리키는 fontFamily, px가 아닌 lineHeight, 없는 변수 참조를 알린다", async () => {
    // given
    const files = await addTextStyle({
      typography: {
        body: {
          literal: { ...BODY_MD, $value: { ...BODY_MD.$value, fontSize: 16 } },
          missing: {
            ...BODY_MD,
            $value: { ...BODY_MD.$value, letterSpacing: undefined },
          },
          serif: {
            ...BODY_MD,
            $value: { ...BODY_MD.$value, fontFamily: "{font.size.md}" },
          },
          ratio: {
            ...BODY_MD,
            $value: { ...BODY_MD.$value, lineHeight: "{font.weight.regular}" },
          },
          ghost: {
            ...BODY_MD,
            $value: { ...BODY_MD.$value, fontSize: "{font.size.xl}" },
          },
        },
      },
    });

    // when
    const result = safeParseFigmaTokens(files);

    // then
    if (result.ok) expect.fail("위반이 있어야 한다");
    expect(
      result.violations.map(({ file, path, rule }) => ({ file, path, rule })),
    ).toEqual([
      {
        file: "Style/default.tokens.json",
        path: "typography.body.literal",
        rule: "style-reference",
      },
      {
        file: "Style/default.tokens.json",
        path: "typography.body.missing",
        rule: "style-reference",
      },
      {
        file: "Style/default.tokens.json",
        path: "typography.body.serif",
        rule: "typography-font-family",
      },
      {
        file: "Style/default.tokens.json",
        path: "typography.body.ratio",
        rule: "typography-line-height",
      },
      {
        file: "Style/default.tokens.json",
        path: "typography.body.ghost",
        rule: "reference-exists",
      },
    ]);
  });

  it("typography가 아닌 Style과 typography.<그룹>.<크기>가 아닌 경로를 알린다", async () => {
    // given
    const files = await addTextStyle({
      typography: { body: BODY_MD, label: { md: { sm: BODY_MD } } },
      font: { body: { md: BODY_MD } },
      border: { $type: "border", $value: "1px solid" },
    });

    // when
    const result = safeParseFigmaTokens(files);

    // then
    if (result.ok) expect.fail("위반이 있어야 한다");
    expect(result.violations.map(({ path, rule }) => ({ path, rule }))).toEqual(
      [
        { path: "border", rule: "style-type" },
        { path: "typography.body", rule: "style-path" },
        { path: "typography.label.md.sm", rule: "style-path" },
        { path: "font.body.md", rule: "style-path" },
      ],
    );
  });

  it("Primitive의 string은 font 범주에서만 받는다", async () => {
    // given
    const files = editTokenFile({
      files: await addTextStyle({}),
      file: FIGMA_TOKEN_FILES.primitive,
      edit: (json) => {
        json.radius.label = { $type: "string", $value: "md" };
      },
    });

    // when
    const result = safeParseFigmaTokens(files);

    // then
    if (result.ok) expect.fail("위반이 있어야 한다");
    expect(result.violations.map(({ path, rule }) => ({ path, rule }))).toEqual(
      [{ path: "radius.label", rule: "primitive-type" }],
    );
  });
});

describe(`${parseFigmaTokens.name}의 Effect Style`, () => {
  /** Figma 기본 export가 그림자 변수를 내는 모양의 Primitive `shadow` 범주 */
  const SHADOW = {
    "offset-x": { none: { $type: "number", $value: 0 } },
    "offset-y": { sm: { $type: "number", $value: 1 } },
    blur: { sm: { $type: "number", $value: 2 } },
    spread: { none: { $type: "number", $value: 0 } },
  };

  /** 그림자 한 겹. 필드는 모두 Primitive `shadow`와 Semantic `shadow-default`를 가리킨다 */
  const LAYER = {
    color: "{shadow-default}",
    offsetX: "{shadow.offset-x.none}",
    offsetY: "{shadow.offset-y.sm}",
    blur: "{shadow.blur.sm}",
    spread: "{shadow.spread.none}",
  };

  /** 기본 export fixture에 `shadow` Primitive, Semantic `shadow-default`, `style`을 내용으로 하는 Style 파일을 더한다 */
  async function addEffectStyle(
    style: Record<string, unknown>,
  ): Promise<FigmaTokenFiles> {
    let files = editTokenFile({
      files: await readFigmaExportFixture(),
      file: FIGMA_TOKEN_FILES.primitive,
      edit: (json) => {
        json.shadow = SHADOW;
      },
    });
    for (const file of Object.values(FIGMA_TOKEN_FILES.semantic)) {
      files = editTokenFile({
        files,
        file,
        edit: (json) => {
          json["shadow-default"] = toComposedColor({
            targetVariableName: "color/gray/950",
            opacity: 10,
          });
        },
      });
    }
    return { ...files, [FIGMA_TOKEN_FILES.style]: JSON.stringify(style) };
  }

  it("한 겹 그림자와 여러 겹 그림자(배열)를 shadow 복합 토큰 그대로 돌려준다", async () => {
    // given
    const style = {
      shadow: {
        raised: { $type: "shadow", $value: LAYER },
        modal: { $type: "shadow", $value: [LAYER, LAYER] },
      },
    };

    // when
    const collections = parseFigmaTokens(await addEffectStyle(style));

    // then
    expect(collections.style).toEqual(style);
  });

  it("inset이 있는 그림자, 참조가 아닌 필드, shadow Role이 아닌 색, 없는 변수 참조, shadow.<이름>이 아닌 경로를 알린다", async () => {
    // given
    const files = await addEffectStyle({
      shadow: {
        inner: { $type: "shadow", $value: { ...LAYER, inset: true } },
        literal: { $type: "shadow", $value: [LAYER, { ...LAYER, blur: 2 }] },
        tinted: {
          $type: "shadow",
          $value: { ...LAYER, color: "{bg-surface}" },
        },
        ghost: {
          $type: "shadow",
          $value: { ...LAYER, offsetY: "{shadow.offset-y.xl}" },
        },
        overlay: { md: { $type: "shadow", $value: LAYER } },
      },
    });

    // when
    const result = safeParseFigmaTokens(files);

    // then
    if (result.ok) expect.fail("위반이 있어야 한다");
    expect(result.violations.map(({ path, rule }) => ({ path, rule }))).toEqual(
      [
        { path: "shadow.overlay.md", rule: "style-path" },
        { path: "shadow.inner", rule: "shadow-inset" },
        { path: "shadow.literal", rule: "style-reference" },
        { path: "shadow.tinted", rule: "shadow-color" },
        { path: "shadow.ghost", rule: "reference-exists" },
      ],
    );
  });

  it("Effect Style의 color가 아닌 필드와 Text Style의 필드가 Semantic을 가리키면 알린다", async () => {
    // given
    const files = editTokenFile({
      files: await addEffectStyle({
        shadow: {
          blurry: {
            $type: "shadow",
            $value: { ...LAYER, blur: "{shadow-default}" },
          },
        },
      }),
      file: FIGMA_TOKEN_FILES.style,
      edit: (json) => {
        json.typography = {
          body: {
            md: {
              $type: "typography",
              $value: {
                fontFamily: "{font.family.sans}",
                fontSize: "{bg-surface}",
                fontWeight: "{font.weight.regular}",
                lineHeight: "{font.line-height.md}",
                letterSpacing: "{font.letter-spacing.normal}",
              },
            },
          },
        };
      },
    });

    // when
    const result = safeParseFigmaTokens(files);

    // then
    if (result.ok) expect.fail("위반이 있어야 한다");
    expect(
      result.violations
        .filter(({ rule }) => rule === "style-semantic-target")
        .map(({ path }) => path),
    ).toEqual(["shadow.blurry", "typography.body.md"]);
  });

  it("Primitive의 number를 shadow 범주에서 받고, Semantic의 shadow Role을 받는다", async () => {
    // given, when
    const result = safeParseFigmaTokens(await addEffectStyle({}));

    // then
    expect(result.ok).toBe(true);
  });
});

describe(safeParseFigmaTokens.name, () => {
  it("위반이 없으면 parseFigmaTokens와 같은 collections를 돌려준다", async () => {
    // given
    const files = await readFigmaExportFixture();

    // when
    const result = safeParseFigmaTokens(files);

    // then
    expect(result).toEqual({ ok: true, collections: parseFigmaTokens(files) });
  });

  it("위반이 있으면 던지지 않고 위반 목록을 돌려준다", async () => {
    // given: dark가 빠지고, 알 수 없는 mode가 있다
    const { [FIGMA_TOKEN_FILES.semantic.dark]: _dark, ...files } =
      await readFigmaExportFixture();
    const input: FigmaTokenFiles = {
      ...files,
      "Semantic/high-contrast.tokens.json": "not json",
    };

    // when
    const result = safeParseFigmaTokens(input);

    // then
    expect(result).toEqual({
      ok: false,
      violations: [
        {
          file: "Semantic/dark.tokens.json",
          rule: "token-files",
          detail: "파일이 없다",
        },
        {
          file: "Semantic/high-contrast.tokens.json",
          rule: "token-files",
          detail:
            "토큰 폴더에는 Primitive/default.tokens.json, Semantic/light.tokens.json, Semantic/dark.tokens.json, Style/default.tokens.json만 둔다",
        },
      ],
    });
  });

  it("토큰 규칙 위반도 parseFigmaTokens가 던지는 것과 같은 목록으로 돌려준다", async () => {
    // given: Primitive가 비어 Semantic의 참조가 모두 끊긴다
    const files = await readFigmaExportFixture();
    const input: FigmaTokenFiles = {
      ...files,
      [FIGMA_TOKEN_FILES.primitive]: "{}",
    };

    // when
    const result = safeParseFigmaTokens(input);

    // then
    if (result.ok) expect.fail("위반이 있어야 한다");
    expect(result.violations.length).toBeGreaterThan(0);
    expect(() => parseFigmaTokens(input)).toThrow(
      expect.objectContaining({ violations: result.violations }),
    );
  });
});
