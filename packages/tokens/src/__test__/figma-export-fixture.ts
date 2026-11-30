// 테스트에서 Figma 기본 export fixture를 읽는 함수다. Node API를 쓰므로 src/tsconfig.json의 검사에서 뺀다. 배포하지 않는다.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { FIGMA_TOKEN_FILES } from "../figma-token-files.ts";

/**
 * Figma 기본 export fixture(2026-11에 Figma에서 받은 그대로, fixtures/figma-export/)를 파일 묶음으로 읽는다.
 * @example
 * await readFigmaExportFixture()
 * // { "Primitive/default.tokens.json": "{\n  \"color\": …", "Semantic/light.tokens.json": "…", "Semantic/dark.tokens.json": "…" }
 */
export async function readFigmaExportFixture(): Promise<
  Record<string, string>
> {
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
