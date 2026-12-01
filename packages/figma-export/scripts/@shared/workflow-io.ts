// 동기화 workflow 스크립트(figma-sync.ts, figma-sync-icons.ts)가 함께 쓰는 입출력. 환경 변수를 읽고, 실패를 job 출력에 남긴다.
import { appendFile } from "node:fs/promises";

/** 환경 변수를 읽는다. 없으면 workflow 설정이 잘못된 것이므로 던진다 */
export function readEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined) throw new Error(`환경 변수 ${name}이 없다`);
  return value;
}

/**
 * 검증 실패 이유를 job 로그의 오류 annotation과 job summary에 남긴다. 끝내는 것(`process.exit(1)`)은 부르는 쪽이 한다.
 * `workflow`는 annotation 제목과 summary 제목에 쓰는 workflow 이름이다. 예: `figma-sync-icons`
 */
export async function reportSyncFailure({
  workflow,
  errors,
}: {
  workflow: string;
  errors: readonly string[];
}): Promise<void> {
  for (const error of errors) {
    console.log(
      `::error title=${workflow} 검증 실패::${escapeAnnotation(error)}`,
    );
  }
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    await appendFile(
      summaryFile,
      [
        `## ${workflow} 검증 실패`,
        "",
        "PR을 만들지 않았다.",
        "",
        ...errors.map((error) => `- ${error}`),
        "",
      ].join("\n"),
    );
  }
}

/** workflow command의 값에서 줄바꿈과 %를 이스케이프한다. 오류 한 줄이 annotation 하나에 그대로 나오게 한다 */
function escapeAnnotation(text: string): string {
  return text
    .replaceAll("%", "%25")
    .replaceAll("\r", "%0D")
    .replaceAll("\n", "%0A");
}
