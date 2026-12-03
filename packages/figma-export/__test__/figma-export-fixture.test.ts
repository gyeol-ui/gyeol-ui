import { describe, expect, it } from "vitest";
import { FIGMA_TOKEN_FILES } from "../src/figma-token-files.ts";
import { readFigmaExportFixture } from "./figma-export-fixture.ts";

describe(readFigmaExportFixture.name, () => {
  it("기본 export 세 파일과 Style 파일을 토큰 폴더 기준 경로로 묶어 텍스트로 읽는다", async () => {
    // given, when
    const files = await readFigmaExportFixture();

    // then
    expect(Object.keys(files)).toEqual([
      FIGMA_TOKEN_FILES.primitive,
      FIGMA_TOKEN_FILES.semantic.light,
      FIGMA_TOKEN_FILES.semantic.dark,
      FIGMA_TOKEN_FILES.style,
    ]);
    expect(files[FIGMA_TOKEN_FILES.semantic.dark]).toContain(
      '"com.figma.modeName": "dark"',
    );
    expect(files[FIGMA_TOKEN_FILES.style]).toMatch(
      /^\{\n  "typography": \{\n    "heading": \{/,
    );
  });
});
