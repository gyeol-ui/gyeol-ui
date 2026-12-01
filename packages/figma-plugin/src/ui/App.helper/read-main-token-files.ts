import {
  FIGMA_TOKEN_FILES,
  type FigmaTokenFiles,
} from "@gyeol-ui/figma-export";
import { REPOSITORY } from "../@shared/github-repository.ts";
import {
  MAIN_TOKENS_DIR,
  toMainReadFailureReason,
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
    const entries = await Promise.all(
      paths.map(async (path) => [path, await readMainTokenFile(path)] as const),
    );
    return { ok: true, files: Object.fromEntries(entries) };
  } catch (error) {
    if (error instanceof MainReadError) {
      return { ok: false, reason: error.message };
    }
    // fetch는 네트워크 오류(연결 실패, CORS 거부)일 때만 던진다
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, reason: `GitHub에 연결하지 못했다(${message}).` };
  }
}

/** 토큰 파일 하나를 읽는다. GitHub가 실패로 답하면 사용자에게 보여 줄 이유를 담은 {@link MainReadError}를 던진다 */
async function readMainTokenFile(path: string): Promise<string> {
  const response = await fetch(
    `https://api.github.com/repos/${REPOSITORY}/contents/${MAIN_TOKENS_DIR}/${path}?ref=main`,
    // raw 미디어 타입이면 base64로 감싼 JSON 대신 파일 내용을 그대로 받는다
    { headers: { Accept: "application/vnd.github.raw+json" } },
  );
  if (!response.ok) {
    throw new MainReadError(
      toMainReadFailureReason({
        path,
        status: response.status,
        headers: response.headers,
        now: new Date(),
      }),
    );
  }
  return response.text();
}

/** GitHub가 실패로 답했을 때 던진다. 메시지가 사용자에게 보여 줄 이유다 */
class MainReadError extends Error {}
