import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { FIGMA_TOKEN_FILES } from "@gyeol-ui/figma-export";

/**
 * Figma 기본 export fixture(2026-11에 Figma에서 받은 것에서 `ring-offset`만 지운 것, `@gyeol-ui/figma-export`의 fixtures/)에 빈 Style 파일을 더해 토큰 파일 네 개의 묶음으로 읽는다.
 * @example
 * await readFigmaExportFixture()
 * // { "Primitive/default.tokens.json": "{\n  \"color\": …", "Semantic/light.tokens.json": "…", "Semantic/dark.tokens.json": "…", "Style/default.tokens.json": "{}" }
 */
export async function readFigmaExportFixture(): Promise<
  Record<string, string>
> {
  const paths = [
    FIGMA_TOKEN_FILES.primitive,
    FIGMA_TOKEN_FILES.semantic.light,
    FIGMA_TOKEN_FILES.semantic.dark,
  ];
  const exported = Object.fromEntries(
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
  return { ...exported, [FIGMA_TOKEN_FILES.style]: EMPTY_STYLE_FILE };
}

/** Style이 없는 Figma에서 토큰 내보내기 플러그인이 내는 Style 파일. 기본 export에는 Style 파일이 없다(ADR-0012) */
const EMPTY_STYLE_FILE = "{}";
