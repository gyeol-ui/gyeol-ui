/** 디렉터리 바로 아래 파일 하나. `sha`는 그 파일 내용의 git blob SHA다 */
export interface DirectoryEntry {
  name: string;
  sha: string;
}

/**
 * GitHub contents API의 디렉터리 응답(`[{ name, path, sha, type }, …]`)에서 파일(`type: "file"`)의 이름과 git blob SHA만 꺼낸다. 하위 디렉터리는 뺀다.
 * 배열이 아니면(경로가 파일이라 파일 하나의 응답이 온 경우 등) `undefined`다
 */
export function toDirectoryEntries(
  body: unknown,
): DirectoryEntry[] | undefined {
  if (!Array.isArray(body)) return undefined;
  return body.flatMap((entry: unknown) =>
    isRecord(entry) &&
    entry.type === "file" &&
    typeof entry.name === "string" &&
    typeof entry.sha === "string"
      ? [{ name: entry.name, sha: entry.sha }]
      : [],
  );
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
