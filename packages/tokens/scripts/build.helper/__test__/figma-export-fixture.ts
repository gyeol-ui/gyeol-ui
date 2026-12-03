import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { FIGMA_TOKEN_FILES } from "@gyeol-ui/figma-export";

/**
 * 토큰 fixture(`@gyeol-ui/figma-export`의 fixtures/)를 토큰 파일 네 개의 묶음으로 읽는다. Variables 세 파일은 2026-12에 Figma에서 받은 기본 export이고, Style 파일은 같은 순간의 Style을 내보냈을 때의 기대값으로 손으로 썼다(ADR-0012).
 * @example
 * await readFigmaExportFixture()
 * // { "Primitive/default.tokens.json": "{\n  \"color\": …", "Semantic/light.tokens.json": "…", "Semantic/dark.tokens.json": "…", "Style/default.tokens.json": "{\n  \"typography\": …" }
 */
export async function readFigmaExportFixture(): Promise<
  Record<string, string>
> {
  const paths = [
    FIGMA_TOKEN_FILES.primitive,
    FIGMA_TOKEN_FILES.semantic.light,
    FIGMA_TOKEN_FILES.semantic.dark,
    FIGMA_TOKEN_FILES.style,
  ];
  return Object.fromEntries(
    await Promise.all(
      paths.map(async (path) => [
        path,
        await readFile(
          fileURLToPath(
            new URL(
              `../../../../figma-export/fixtures/${path}`,
              import.meta.url,
            ),
          ),
          "utf8",
        ),
      ]),
    ),
  );
}
