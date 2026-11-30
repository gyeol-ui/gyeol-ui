/** 저장소 루트 기준 토큰 원본 디렉터리. 토큰 파일 경로(`Primitive/default.tokens.json`)는 이 디렉터리 기준이다 */
export const MAIN_TOKENS_DIR = "packages/tokens/tokens";

/**
 * `main`의 토큰 파일을 읽다 실패한 GitHub 응답을 사용자에게 보여 줄 이유로 바꾼다.
 * - 요청 한도(남은 한도 0인 403/429, 또는 `retry-after`가 있는 2차 한도)면 한도가 풀릴 때까지 남은 시간을 분 단위로 올려 알려 준다. 헤더로 알 수 없으면 시간 없이 알린다
 * - 404면 그 파일이 `main`에 없다고 알려 준다
 * - 그 밖에는 상태 코드를 알려 준다
 */
export function toMainReadFailureReason({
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
  if (isRateLimited({ status, headers })) {
    const waitSeconds = findRateLimitWaitSeconds({ headers, now });
    const when =
      waitSeconds === undefined
        ? "잠시"
        : `${Math.max(1, Math.ceil(waitSeconds / 60))}분`;
    return `GitHub API 요청 한도(인증 없이 시간당 60번)를 다 썼다. ${when} 뒤에 다시 읽는다.`;
  }
  if (status === 404) return `main에서 ${repoPath}을 찾지 못했다.`;
  return `GitHub에 ${repoPath}을 요청해 HTTP ${status} 응답을 받았다.`;
}

/** 요청 한도에 걸린 응답인지. 남은 한도가 0인 403/429(1차 한도)나 `retry-after`가 있는 403/429(2차 한도)다 */
const isRateLimited = ({
  status,
  headers,
}: {
  status: number;
  headers: Pick<Headers, "get">;
}): boolean =>
  (status === 403 || status === 429) &&
  (headers.get("retry-after") !== null ||
    headers.get("x-ratelimit-remaining") === "0");

/** 요청 한도가 풀릴 때까지 남은 초. 헤더에서 숫자로 읽을 수 없으면 `undefined`다 */
function findRateLimitWaitSeconds({
  headers,
  now,
}: {
  headers: Pick<Headers, "get">;
  now: Date;
}): number | undefined {
  const retryAfter = headers.get("retry-after");
  const seconds =
    retryAfter !== null
      ? Number(retryAfter)
      : Number(headers.get("x-ratelimit-reset") ?? NaN) - now.getTime() / 1000;
  return Number.isFinite(seconds) ? seconds : undefined;
}
