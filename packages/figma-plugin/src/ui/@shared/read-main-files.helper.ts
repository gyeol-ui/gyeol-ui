/**
 * `main`의 파일을 읽다 실패한 GitHub 응답을 사용자에게 보여 줄 이유로 바꾼다.
 * - 요청 한도(남은 한도 0인 403/429, 또는 `retry-after`가 있는 2차 한도)면 한도가 풀릴 때까지 남은 시간을 분 단위로 올려 알려 준다. 헤더로 알 수 없으면 시간 없이 알린다
 * - 401이면 PAT를 바꾸라고 알려 준다
 * - 한도가 아닌 403이면 PAT에 저장소 내용을 읽을 권한이 없다고 알려 준다. 공개 저장소는 권한을 더하지 않아도 읽히고, 비공개 저장소는 Contents 읽기 권한이 필요하다
 * - 404면 그 파일이 `main`에 없다고 알려 준다
 * - 그 밖에는 상태 코드를 알려 준다
 */
export function toMainReadFailureReason({
  repoPath,
  status,
  headers,
  now,
}: {
  /** 저장소 루트 기준 경로 */
  repoPath: string;
  status: number;
  headers: Pick<Headers, "get">;
  now: Date;
}): string {
  if (isRateLimited({ status, headers })) {
    const waitSeconds = findRateLimitWaitSeconds({ headers, now });
    const when =
      waitSeconds === undefined
        ? "잠시"
        : `${Math.max(1, Math.ceil(waitSeconds / 60))}분`;
    return `GitHub API 요청 한도를 다 썼다. ${when} 뒤에 다시 읽는다.`;
  }
  if (status === 401) {
    return "PAT가 틀렸거나 만료돼 main을 읽지 못했다. PAT를 지우고 새 PAT를 입력한다.";
  }
  if (status === 403) {
    return `PAT로 ${repoPath}을 읽을 권한이 없다. 비공개 저장소면 PAT에 Contents 읽기 권한을 준다.`;
  }
  if (status === 404) return `main에서 ${repoPath}을 찾지 못했다.`;
  return `GitHub에 ${repoPath}을 요청해 HTTP ${status} 응답을 받았다.`;
}

/**
 * GitHub contents API의 디렉터리 응답(`[{ name, path, type }, …]`)에서 파일(`type: "file"`)의 이름만 꺼낸다. 하위 디렉터리는 뺀다.
 * 배열이 아니면(경로가 파일이라 파일 하나의 응답이 온 경우 등) `undefined`다
 */
export function toDirectoryFileNames(body: unknown): string[] | undefined {
  if (!Array.isArray(body)) return undefined;
  return body.flatMap((entry: unknown) =>
    isRecord(entry) && entry.type === "file" && typeof entry.name === "string"
      ? [entry.name]
      : [],
  );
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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
