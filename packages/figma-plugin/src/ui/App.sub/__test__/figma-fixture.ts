import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { FIGMA_TOKEN_FILES } from "@gyeol-ui/figma-export";
import type { ExportedIcon } from "../../../@shared/exported-icon.type.ts";
import type { TokenSourceSnapshot } from "../../../@shared/styles-snapshot.type.ts";

/**
 * 2026-12에 Figma 라이브러리에서 Plugin API로 뜬 토큰 내보내기 입력(`@gyeol-ui/figma-export`의 fixtures/snapshot.json)을 읽는다.
 * 플러그인 main이 UI로 보내는 모양 그대로 collection, variable, 로컬 Text Style, Effect Style을 담는다.
 * @example
 * await readSnapshotFixture()
 * // { collections: [{ id: "VariableCollectionId:5:2", name: "Primitive", … }, …], variables: [{ id: "VariableID:5:3", name: "color/white", … }, …],
 * //   textStyles: [{ name: "heading/xl", … }, …], effectStyles: [{ name: "raised", … }, …] }
 */
export async function readSnapshotFixture(): Promise<TokenSourceSnapshot> {
  return JSON.parse(await readFixtureFile("snapshot.json"));
}

/**
 * {@link readSnapshotFixture}와 같은 순간의 토큰 파일 네 개(`@gyeol-ui/figma-export`의 fixtures/)를 토큰 폴더 기준 경로로 묶어 읽는다.
 * Variables 세 파일은 Figma 기본 export이고, Style 파일은 기본 export에 나오지 않아 기대값을 손으로 썼다(ADR-0012). 스냅샷을 내보냈을 때 나와야 하는 결과다.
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
