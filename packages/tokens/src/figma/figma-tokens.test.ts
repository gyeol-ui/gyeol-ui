import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  FIGMA_TOKEN_FILES,
  parseFigmaTokens,
  TokenValidationError,
  type FigmaTokenFiles,
} from "./index.ts";
import { toStyleDictionaryTokens } from "./figma-tokens.ts";

/** Figma 기본 export fixture(2026-11에 Figma에서 받은 그대로)를 파일 묶음으로 읽는다 */
async function readFigmaExportFixture(): Promise<Record<string, string>> {
  const paths = [
    FIGMA_TOKEN_FILES.primitive,
    FIGMA_TOKEN_FILES.semantic.light,
    FIGMA_TOKEN_FILES.semantic.dark,
  ];
  return Object.fromEntries(
    await Promise.all(
      paths.map(async (path) => [
        path,
        await readFile(
          fileURLToPath(
            new URL(`../../fixtures/figma-export/${path}`, import.meta.url),
          ),
          "utf8",
        ),
      ]),
    ),
  );
}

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
