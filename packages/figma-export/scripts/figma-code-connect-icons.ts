// figma-code-connect workflow(.github/workflows/figma-code-connect.yml)가 publish 전에 부르는 스크립트다.
// Figma REST로 라이브러리의 publish된 컴포넌트를 읽어 Icon batch JSON을 쓴다. 변환과 검증은 toIconCodeConnectBatch가 한다.
//
// 입력(환경 변수)
// - FIGMA_FILE_KEY: 라이브러리 파일의 file key
// - FIGMA_ACCESS_TOKEN: Figma PAT. REST GET /v1/files/:file_key/components는 scope library_content:read가 필요하다
// - FIGMA_COMPONENTS_FILE: 있으면 REST를 부르지 않고 이 파일을 REST 응답으로 읽는다. 토큰이 없는 PR CI가
//   응답 fixture(fixtures/figma-components.json)로 batch JSON을 만들어 `figma connect parse`가 Icon batch template도 읽게 하려는 것이다
//
// 출력: packages/icons/src/icons.figma.batch.json. 커밋하지 않는다(gitignore).
// 실패하면 던지고 끝난다. 이유는 job 로그에 남는다.
//
// publish job은 루트 의존성만 설치한다. 그래서 src/index.ts가 아니라 SVGO를 불러오지 않는 함수 파일을 직접 import한다.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { toIconCodeConnectBatch } from "../src/to-icon-code-connect-batch.ts";
import { readEnv } from "./@shared/workflow-io.ts";

const batchFile = fileURLToPath(
  new URL("../../icons/src/icons.figma.batch.json", import.meta.url),
);

const fileKey = readEnv("FIGMA_FILE_KEY");
const componentsFile = process.env.FIGMA_COMPONENTS_FILE;

const batch = toIconCodeConnectBatch({
  response: componentsFile
    ? JSON.parse(await readFile(componentsFile, "utf8"))
    : await fetchComponents(),
  fileKey,
});
await writeFile(batchFile, `${JSON.stringify(batch, null, 2)}\n`);
console.log(
  `Icon ${batch.components.length}개의 batch JSON을 썼다: ${batch.components.map(({ name }) => name).join(", ")}`,
);

/** Figma REST로 파일의 publish된 컴포넌트 목록을 읽는다. 실패하면 상태 코드와 본문을 담아 던진다 */
async function fetchComponents(): Promise<unknown> {
  const response = await fetch(
    `https://api.figma.com/v1/files/${encodeURIComponent(fileKey)}/components`,
    { headers: { "X-Figma-Token": readEnv("FIGMA_ACCESS_TOKEN") } },
  );
  if (!response.ok) {
    throw new Error(
      `Figma REST GET /v1/files/:file_key/components가 ${response.status}로 실패했다: ${await response.text()}`,
    );
  }
  return response.json();
}
