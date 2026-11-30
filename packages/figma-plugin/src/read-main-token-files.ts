import {
  FIGMA_TOKEN_FILES,
  type FigmaTokenFiles,
} from "@gyeol-ui/tokens/figma";
import {
  MAIN_TOKENS_DIR,
  toMainReadFailure,
} from "./read-main-token-files.helper.ts";

/** `main`의 토큰 파일을 읽은 결과. 읽지 못했으면 사용자에게 보여 줄 이유를 담는다 */
export type MainTokenFiles =
  { ok: true; files: FigmaTokenFiles } | { ok: false; reason: string };

/**
 * `main`의 토큰 파일 세 개를 `api.github.com`에서 인증 없이 읽는다. 실패해도 던지지 않고 이유를 돌려준다.
 * 인증 없는 요청은 IP마다 시간당 60번까지라 한 번 읽을 때 세 번을 쓴다.
 */
export async function readMainTokenFiles(): Promise<MainTokenFiles> {
  const paths = [
    FIGMA_TOKEN_FILES.primitive,
    FIGMA_TOKEN_FILES.semantic.light,
    FIGMA_TOKEN_FILES.semantic.dark,
  ];
  try {
    const results = await Promise.all(paths.map(readMainTokenFile));
    const failure = results.find((result) => !result.ok);
    if (failure !== undefined) return { ok: false, reason: failure.reason };
    return {
      ok: true,
      files: Object.fromEntries(
        results.map((result, i) => [paths[i], result.ok ? result.text : ""]),
      ),
    };
  } catch (error) {
    // fetch는 네트워크 오류(연결 실패, CORS 거부)일 때만 던진다
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, reason: `GitHub에 연결하지 못했다(${message}).` };
  }
}

async function readMainTokenFile(
  path: string,
): Promise<{ ok: true; text: string } | { ok: false; reason: string }> {
  const response = await fetch(
    `https://api.github.com/repos/${REPOSITORY}/contents/${MAIN_TOKENS_DIR}/${path}?ref=main`,
    // raw 미디어 타입이면 base64로 감싼 JSON 대신 파일 내용을 그대로 받는다
    { headers: { Accept: "application/vnd.github.raw+json" } },
  );
  if (!response.ok) {
    return {
      ok: false,
      reason: toMainReadFailure({
        path,
        status: response.status,
        headers: response.headers,
        now: new Date(),
      }),
    };
  }
  return { ok: true, text: await response.text() };
}

const REPOSITORY = "gyeol-ui/gyeol-ui";
