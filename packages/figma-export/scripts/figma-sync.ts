// figma-sync workflow(.github/workflows/figma-sync.yml)가 부르는 스크립트다.
// 검증과 PR 본문 계산은 prepareFigmaSync가 하고, 여기서는 환경 변수를 읽고 결과를 파일과 job 출력에 쓰기만 한다.
//
// 입력(환경 변수)
// - FIGMA_SYNC_TOKENS: dispatch input `tokens`. 파일 경로 → 내용 JSON을 gzip으로 압축하고 base64로 바꾼 것
// - FIGMA_SYNC_TITLE: dispatch input `title`. PR 제목
// - FIGMA_SYNC_BODY_FILE: PR 본문을 쓸 파일 경로
//
// 통과하면 토큰 폴더(packages/tokens/tokens/)의 토큰 파일을 input의 내용으로 덮어쓰고 PR 본문을 쓴다.
// Style 파일은 첫 동기화 전에는 저장소에 없을 수 있고, input에 있을 때만 쓴다.
// 쓰는 경로는 FIGMA_TOKEN_FILES로 정해져 있고, input의 파일 경로로 정하지 않는다.
// 실패하면 이유를 job 로그의 오류 annotation과 job summary에 남기고 exit code 1로 끝난다.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
// src/index.ts는 아이콘 검증(SVGO)까지 다시 내보낸다. 이 스크립트는 의존성 없이 돌아야 하므로(ADR-0008) 토큰 모듈을 직접 import한다
import { COLOR_SCHEMES, FIGMA_TOKEN_FILES } from "../src/figma-token-files.ts";
import { readEnv, reportSyncFailure } from "./@shared/workflow-io.ts";
import { prepareFigmaSync } from "./figma-sync.helper/prepare-figma-sync.ts";

const tokensDir = fileURLToPath(
  new URL("../../tokens/tokens", import.meta.url),
);
const paths = [
  FIGMA_TOKEN_FILES.primitive,
  ...COLOR_SCHEMES.map((c) => FIGMA_TOKEN_FILES.semantic[c]),
];

const base = Object.fromEntries(
  (
    await Promise.all(
      [...paths, FIGMA_TOKEN_FILES.style].map(async (path) => {
        const content = await readFile(join(tokensDir, path), "utf8").catch(
          (error: unknown) => {
            if (path === FIGMA_TOKEN_FILES.style && isNotFound(error)) {
              return undefined;
            }
            throw error;
          },
        );
        return content === undefined ? [] : [[path, content] as const];
      }),
    )
  ).flat(),
);

const result = await prepareFigmaSync({
  input: readEnv("FIGMA_SYNC_TOKENS"),
  title: readEnv("FIGMA_SYNC_TITLE"),
  base,
});

if (!result.ok) {
  await reportSyncFailure({ workflow: "figma-sync", errors: result.errors });
  process.exit(1);
}

for (const path of paths) {
  const content = result.files[path];
  // 검증을 통과했으면 세 파일이 모두 있다. 없으면 prepareFigmaSync의 버그다
  if (content === undefined) throw new Error(`검증한 파일에 ${path}이 없다`);
  await writeFile(join(tokensDir, path), content);
}
const style = result.files[FIGMA_TOKEN_FILES.style];
if (style !== undefined) {
  const stylePath = join(tokensDir, FIGMA_TOKEN_FILES.style);
  await mkdir(dirname(stylePath), { recursive: true });
  await writeFile(stylePath, style);
}
await writeFile(readEnv("FIGMA_SYNC_BODY_FILE"), result.body);
console.log(
  `토큰 파일 ${paths.length + (style === undefined ? 0 : 1)}개와 PR 본문을 썼다`,
);

function isNotFound(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
