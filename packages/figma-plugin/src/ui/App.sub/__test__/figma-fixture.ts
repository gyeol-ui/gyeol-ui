import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { FIGMA_TOKEN_FILES } from "@gyeol-ui/figma-export";
import type { ExportedIcon } from "../../../@shared/exported-icon.type.ts";
import type { VariablesSnapshot } from "../../../@shared/variables-snapshot.type.ts";

/**
 * 같은 Figma 상태에서 2026-11에 뜬 Plugin API 스냅샷(`@gyeol-ui/figma-export`의 fixtures/snapshot.json)을 읽는다.
 * @example
 * await readSnapshotFixture()
 * // { collections: [{ id: "VariableCollectionId:5:2", name: "Primitive", … }, …], variables: [{ id: "VariableID:5:3", name: "color/white", … }, …] }
 */
export async function readSnapshotFixture(): Promise<VariablesSnapshot> {
  return JSON.parse(await readFixtureFile("snapshot.json"));
}

/**
 * 스냅샷과 같은 순간의 Figma 기본 export(`@gyeol-ui/figma-export`의 fixtures/)를 파일 묶음으로 읽는다.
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

/**
 * Figma `Icons` 페이지에서 뜬 SVG(`@gyeol-ui/figma-export`의 fixtures/icons/)를 main이 UI로 보내는 모양(컴포넌트 이름과 SVG 문자열 목록)으로 읽는다. 이름 순이다.
 * @example
 * await readIconExportFixture()
 * // [{ name: "check", svg: "<svg width=\"24\" height=\"24\" …" }, { name: "chevron-down", svg: "…" }, …]
 */
export async function readIconExportFixture(): Promise<ExportedIcon[]> {
  const files = (await readdir(fixturePath("icons")))
    .filter((file) => file.endsWith(".svg"))
    .toSorted();
  return Promise.all(
    files.map(async (file) => ({
      name: file.replace(/\.svg$/, ""),
      svg: await readFixtureFile(`icons/${file}`),
    })),
  );
}

/**
 * {@link readIconExportFixture}의 Icon을 내보낸 뒤 검증하는 아이콘 SVG 묶음(`<컴포넌트 이름>.svg` → SVG)으로 읽는다. `main`의 `packages/icons/svg/`를 읽은 묶음과 같은 모양이다.
 * @example
 * await readIconFilesFixture()
 * // { "check.svg": "<svg width=\"24\" height=\"24\" …", "chevron-down.svg": "…", … }
 */
export async function readIconFilesFixture(): Promise<Record<string, string>> {
  const icons = await readIconExportFixture();
  return Object.fromEntries(icons.map(({ name, svg }) => [`${name}.svg`, svg]));
}

const readFixtureFile = (path: string): Promise<string> =>
  readFile(fixturePath(path), "utf8");

const fixturePath = (path: string): string =>
  fileURLToPath(
    new URL(`../../../../../figma-export/fixtures/${path}`, import.meta.url),
  );
