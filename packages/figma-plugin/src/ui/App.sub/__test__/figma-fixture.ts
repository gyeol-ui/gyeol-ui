import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { FIGMA_TOKEN_FILES } from "@gyeol-ui/figma-export";
import type { ExportedIcon } from "../../../@shared/exported-icon.type.ts";
import type {
  SnapshotVariable,
  VariablesSnapshot,
} from "../../../@shared/variables-snapshot.type.ts";
import type {
  StylesSnapshot,
  TokenSourceSnapshot,
} from "../../../@shared/styles-snapshot.type.ts";

/**
 * 같은 Figma 상태에서 2026-11에 뜬 Plugin API 스냅샷(`@gyeol-ui/figma-export`의 fixtures/snapshot.json, `ring-offset`만 지웠다)을 읽는다.
 * @example
 * await readSnapshotFixture()
 * // { collections: [{ id: "VariableCollectionId:5:2", name: "Primitive", … }, …], variables: [{ id: "VariableID:5:3", name: "color/white", … }, …] }
 */
export async function readSnapshotFixture(): Promise<VariablesSnapshot> {
  return JSON.parse(await readFixtureFile("snapshot.json"));
}

/**
 * Figma 티켓(#168)에서 2026-12에 Plugin API로 뜬 Text Style, Effect Style과 그 Style이 바인딩한 변수(`@gyeol-ui/figma-export`의 fixtures/style/input-snapshot.json)를 읽는다.
 * 변수에는 id, 이름, 타입, scope, collection, 값만 있다.
 * @example
 * await readStyleSnapshotFixture()
 * // { textStyles: [{ name: "heading/xl", boundVariables: { fontSize: { type: "VARIABLE_ALIAS", id: "VariableID:58:9" }, … }, … }, …], effectStyles: […], variables: […] }
 */
export async function readStyleSnapshotFixture(): Promise<
  StylesSnapshot & {
    variables: Pick<
      SnapshotVariable,
      | "id"
      | "name"
      | "resolvedType"
      | "scopes"
      | "variableCollectionId"
      | "valuesByMode"
    >[];
  }
> {
  return JSON.parse(await readFixtureFile("style/input-snapshot.json"));
}

/**
 * 2026-11 Variables 스냅샷({@link readSnapshotFixture})에 2026-12 Style 스냅샷({@link readStyleSnapshotFixture})의 Style을 더한 토큰 내보내기 입력을 만든다.
 * Style이 바인딩한 변수 중 Variables 스냅샷에 없는 것(`font/*`, `shadow/*`, `shadow-default`)은 변수 목록과 그 collection의 `variableIds`에 더한다. 그래서 내보낸 파일이 검증을 통과한다.
 * @example
 * await readTokenSourceSnapshotFixture()
 * // { collections: […], variables: [… 2026-11 변수, … Style이 바인딩한 변수], textStyles: […], effectStyles: […] }
 */
export async function readTokenSourceSnapshotFixture(): Promise<TokenSourceSnapshot> {
  const snapshot = await readSnapshotFixture();
  const style = await readStyleSnapshotFixture();
  const known = new Set(snapshot.variables.map(({ id }) => id));
  const added = style.variables
    .filter(({ id }) => !known.has(id))
    .map((variable) => ({
      key: variable.id,
      description: "",
      hiddenFromPublishing: false,
      codeSyntax: {},
      ...variable,
    }));
  const collections = snapshot.collections.map((collection) => ({
    ...collection,
    variableIds: [
      ...collection.variableIds,
      ...added
        .filter((v) => v.variableCollectionId === collection.id)
        .map(({ id }) => id),
    ],
  }));
  return {
    collections,
    variables: [...snapshot.variables, ...added],
    textStyles: style.textStyles,
    effectStyles: style.effectStyles,
  };
}

/**
 * {@link readStyleSnapshotFixture}의 Style을 내보냈을 때 기대하는 Style 파일(`@gyeol-ui/figma-export`의 fixtures/style/expected.tokens.json). spec의 초기 값 표로 손으로 썼다.
 * @example
 * await readExpectedStyleFileFixture()
 * // "{\n  \"typography\": {\n    \"heading\": …"
 */
export const readExpectedStyleFileFixture = (): Promise<string> =>
  readFixtureFile("style/expected.tokens.json");

/**
 * 스냅샷과 같은 순간의 Figma 기본 export(`@gyeol-ui/figma-export`의 fixtures/)에 빈 Style 파일을 더해 토큰 파일 네 개의 묶음으로 읽는다. Style이 없는 스냅샷을 내보낸 결과와 같다.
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
      paths.map(async (path) => [path, await readFixtureFile(path)]),
    ),
  );
  return { ...exported, [FIGMA_TOKEN_FILES.style]: EMPTY_STYLE_FILE };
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

/** Style이 없는 Figma에서 토큰 내보내기 플러그인이 내는 Style 파일. 기본 export에는 Style 파일이 없다(ADR-0012) */
const EMPTY_STYLE_FILE = "{}";
