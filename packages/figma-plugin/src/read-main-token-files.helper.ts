/** 저장소 루트 기준 토큰 원본 디렉터리. 토큰 파일 경로(`Primitive/default.tokens.json`)는 이 디렉터리 기준이다 */
export const MAIN_TOKENS_DIR = "packages/tokens/tokens";

/**
 * `main`의 토큰 파일을 읽다 실패한 GitHub 응답을 사용자에게 보여 줄 이유로 바꾼다.
 * - 요청 한도(남은 한도 0인 403/429, 또는 `retry-after`가 있는 2차 한도)면 한도가 풀릴 때까지 남은 시간을 분 단위로 올려 알려 준다
 * - 404면 그 파일이 `main`에 없다고 알려 준다
 * - 그 밖에는 상태 코드를 알려 준다
 */
export function toMainReadFailure({
  path,
  status,
  headers,
  now,
}: {
  /** 토큰 폴더 기준 파일 경로 */
  path: string;
  status: number;
  headers: Pick<Headers, "get">;
  now: Date;
}): string {
  const repoPath = `${MAIN_TOKENS_DIR}/${path}`;
  const waitSeconds = findRateLimitWaitSeconds({ status, headers, now });
  if (waitSeconds !== undefined) {
    const minutes = Math.max(1, Math.ceil(waitSeconds / 60));
    return `GitHub API 요청 한도(인증 없이 시간당 60번)를 다 썼다. ${minutes}분 뒤에 다시 읽는다.`;
  }
  if (status === 404) return `main에서 ${repoPath}을 찾지 못했다.`;
  return `GitHub에 ${repoPath}을 요청해 HTTP ${status} 응답을 받았다.`;
}

/** 요청 한도에 걸린 응답이면 한도가 풀릴 때까지 남은 초를, 아니면 `undefined`를 돌려준다 */
function findRateLimitWaitSeconds({
  status,
  headers,
  now,
}: {
  status: number;
  headers: Pick<Headers, "get">;
  now: Date;
}): number | undefined {
  if (status !== 403 && status !== 429) return undefined;
  const retryAfter = headers.get("retry-after");
  if (retryAfter !== null) return Number(retryAfter);
  if (headers.get("x-ratelimit-remaining") !== "0") return undefined;
  const resetSeconds = Number(headers.get("x-ratelimit-reset"));
  return resetSeconds - now.getTime() / 1000;
}
