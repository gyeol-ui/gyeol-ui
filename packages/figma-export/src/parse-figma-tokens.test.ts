import { describe, expect, it } from "vitest";
import {
  FIGMA_TOKEN_FILES,
  parseFigmaTokens,
  TokenValidationError,
  type FigmaTokenFiles,
} from "./index.ts";
import { readFigmaExportFixture } from "../__test__/figma-export-fixture.ts";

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
