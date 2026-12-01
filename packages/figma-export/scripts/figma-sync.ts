// figma-sync workflow(.github/workflows/figma-sync.yml)가 부르는 스크립트다.
// 검증과 PR 본문 계산은 prepareFigmaSync가 하고, 여기서는 환경 변수를 읽고 결과를 파일과 job 출력에 쓰기만 한다.
//
// 입력(환경 변수)
// - FIGMA_SYNC_TOKENS: dispatch input `tokens`. 파일 경로 → 내용 JSON을 gzip으로 압축하고 base64로 바꾼 것
// - FIGMA_SYNC_TITLE: dispatch input `title`. PR 제목
// - FIGMA_SYNC_BODY_FILE: PR 본문을 쓸 파일 경로
//
// 통과하면 토큰 폴더(packages/tokens/tokens/)의 세 파일을 input의 내용으로 덮어쓰고 PR 본문을 쓴다.
// 쓰는 경로는 FIGMA_TOKEN_FILES로 정해져 있고, input의 파일 경로로 정하지 않는다.
// 실패하면 이유를 job 로그의 오류 annotation과 job summary에 남기고 exit code 1로 끝난다.
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { COLOR_SCHEMES, FIGMA_TOKEN_FILES } from "../src/index.ts";
import { prepareFigmaSync } from "./figma-sync.helper/prepare-figma-sync.ts";

const tokensDir = fileURLToPath(
  new URL("../../tokens/tokens", import.meta.url),
);
const paths = [
  FIGMA_TOKEN_FILES.primitive,
  ...COLOR_SCHEMES.map((c) => FIGMA_TOKEN_FILES.semantic[c]),
];

const base = Object.fromEntries(
  await Promise.all(
    paths.map(async (path) => [
      path,
      await readFile(join(tokensDir, path), "utf8"),
    ]),
  ),
);

const result = await prepareFigmaSync({
  input: readEnv("FIGMA_SYNC_TOKENS"),
  title: readEnv("FIGMA_SYNC_TITLE"),
  base,
});

if (!result.ok) {
  for (const error of result.errors) {
    console.log(
      `::error title=figma-sync 검증 실패::${escapeAnnotation(error)}`,
    );
  }
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    await appendFile(
      summaryFile,
      [
        "## figma-sync 검증 실패",
        "",
        "PR을 만들지 않았다.",
        "",
        ...result.errors.map((error) => `- ${error}`),
        "",
      ].join("\n"),
    );
  }
  process.exit(1);
}

for (const path of paths) {
  const content = result.files[path];
  // 검증을 통과했으면 세 파일이 모두 있다. 없으면 prepareFigmaSync의 버그다
  if (content === undefined) throw new Error(`검증한 파일에 ${path}이 없다`);
  await writeFile(join(tokensDir, path), content);
}
await writeFile(readEnv("FIGMA_SYNC_BODY_FILE"), result.body);
console.log(`토큰 파일 ${paths.length}개와 PR 본문을 썼다`);

function readEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined) throw new Error(`환경 변수 ${name}이 없다`);
  return value;
}

/** workflow command의 값에서 줄바꿈과 %를 이스케이프한다. 오류 한 줄이 annotation 하나에 그대로 나오게 한다 */
function escapeAnnotation(text: string): string {
  return text
    .replaceAll("%", "%25")
    .replaceAll("\r", "%0D")
    .replaceAll("\n", "%0A");
}
