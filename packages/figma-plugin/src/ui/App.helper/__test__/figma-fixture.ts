import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { FIGMA_TOKEN_FILES } from "@gyeol-ui/tokens/figma";
import type { VariablesSnapshot } from "../../../@shared/variables-snapshot.type.ts";

/**
 * 같은 Figma 상태에서 2026-11에 뜬 Plugin API 스냅샷(`@gyeol-ui/tokens`의 fixtures/figma-export/snapshot.json)을 읽는다.
 * @example
 * await readSnapshotFixture()
 * // { collections: [{ id: "VariableCollectionId:5:2", name: "Primitive", … }, …], variables: [{ id: "VariableID:5:3", name: "color/white", … }, …] }
 */
export async function readSnapshotFixture(): Promise<VariablesSnapshot> {
  return JSON.parse(await readFixtureFile("snapshot.json"));
}

/**
 * 스냅샷과 같은 순간의 Figma 기본 export(`@gyeol-ui/tokens`의 fixtures/figma-export/)를 파일 묶음으로 읽는다.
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
      paths.map(async (path) => [path, await readFixtureFile(path)]),
    ),
  );
}

const readFixtureFile = (path: string): Promise<string> =>
  readFile(
    fileURLToPath(
      new URL(
        `../../../../../tokens/fixtures/figma-export/${path}`,
        import.meta.url,
      ),
    ),
    "utf8",
  );
