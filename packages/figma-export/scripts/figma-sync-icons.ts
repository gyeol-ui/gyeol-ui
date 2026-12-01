// figma-sync-icons workflow(.github/workflows/figma-sync-icons.yml)가 부르는 스크립트다.
// 검증과 PR 본문 계산은 prepareFigmaSyncIcons가 하고, 여기서는 환경 변수를 읽고 결과를 파일과 job 출력에 쓰기만 한다.
//
// 입력(환경 변수)
// - FIGMA_SYNC_ICONS: dispatch input `icons`. 파일 이름 → SVG 문자열 JSON을 gzip으로 압축하고 base64로 바꾼 것
// - FIGMA_SYNC_TITLE: dispatch input `title`. PR 제목
// - FIGMA_SYNC_BODY_FILE: PR 본문을 쓸 파일 경로
//
// 통과하면 아이콘 SVG 폴더(packages/icons/svg/)를 input의 Icon으로 맞춘다. 묶음에 없는 Icon의 SVG는 지운다.
// 쓰는 파일 이름은 검증을 통과한 Icon 이름(폴더 없는 kebab-case)에 .svg를 붙인 것뿐이라 폴더 밖을 쓸 수 없다.
// 실패하면 이유를 job 로그의 오류 annotation과 job summary에 남기고 exit code 1로 끝난다.
//
// 비교가 SVGO를 쓰므로 figma-sync와 달리 의존성을 설치해야 돈다(docs/architecture.md "Figma").
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFigmaIcons } from "../src/index.ts";
import { readEnv, reportSyncFailure } from "./@shared/workflow-io.ts";
import { prepareFigmaSyncIcons } from "./figma-sync-icons.helper/prepare-figma-sync-icons.ts";

const iconsDir = fileURLToPath(new URL("../../icons/svg", import.meta.url));

const base = await readIconFiles(iconsDir);

const result = await prepareFigmaSyncIcons({
  input: readEnv("FIGMA_SYNC_ICONS"),
  title: readEnv("FIGMA_SYNC_TITLE"),
  base,
});

if (!result.ok) {
  await reportSyncFailure({
    workflow: "figma-sync-icons",
    errors: result.errors,
  });
  process.exit(1);
}

await mkdir(iconsDir, { recursive: true });
// main의 Icon 중 묶음에 없는 것. Icon이 아닌 파일(`.`으로 시작하는 파일)은 parseFigmaIcons가 빼므로 남는다
const removed = parseFigmaIcons(base)
  .map(({ name }) => `${name}.svg`)
  .filter((file) => !(file in result.files));
for (const file of removed) await rm(join(iconsDir, file));
for (const [file, svg] of Object.entries(result.files)) {
  await writeFile(join(iconsDir, file), svg);
}
await writeFile(readEnv("FIGMA_SYNC_BODY_FILE"), result.body);
console.log(
  `아이콘 SVG ${Object.keys(result.files).length}개를 쓰고 ${removed.length}개를 지웠다. PR 본문을 썼다`,
);

/** 아이콘 SVG 폴더의 파일을 "파일 이름 → 내용" 묶음으로 읽는다. 폴더가 아직 없으면(첫 동기화) 빈 묶음이다 */
async function readIconFiles(dir: string): Promise<Record<string, string>> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return {};
    }
    throw error;
  }
  return Object.fromEntries(
    await Promise.all(
      entries
        .filter((entry) => entry.isFile())
        .map(async ({ name }) => [
          name,
          await readFile(join(dir, name), "utf8"),
        ]),
    ),
  );
}
