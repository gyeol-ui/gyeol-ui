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

describe(parseFigmaTokens.name, () => {
  it("Figma 기본 export 세 파일을 그대로 넣으면 검증을 통과하고 파일마다 JSON을 돌려준다", async () => {
    // given
    const files = await readFigmaExportFixture();

    // when
    const collections = parseFigmaTokens(files);

    // then
    expect(collections.primitive).toHaveProperty(["color", "gray", "950"]);
    expect(collections.semantic.light).toHaveProperty(["alpha", "90"]);
    expect(collections.semantic.dark).toHaveProperty(["border-default"]);
  });

  it("파일이 세 개가 아니면 다른 규칙을 보기 전에 TokenValidationError를 던진다", async () => {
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
        "  Semantic/high-contrast.tokens.json [token-files] 토큰 폴더에는 Primitive/default.tokens.json, Semantic/light.tokens.json, Semantic/dark.tokens.json만 둔다",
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
        json.motion = MOTION;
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
          ...MOTION,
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

/** Figma 기본 export가 TIMING, EASING 변수를 내는 모양의 motion 그룹 */
const MOTION = {
  duration: {
    fast: { $type: "duration", $value: { value: 100, unit: "ms" } },
  },
  easing: {
    standard: { $type: "easing", $value: "cubic-bezier(0.2, 0, 0, 1)" },
  },
};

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
            "토큰 폴더에는 Primitive/default.tokens.json, Semantic/light.tokens.json, Semantic/dark.tokens.json만 둔다",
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
