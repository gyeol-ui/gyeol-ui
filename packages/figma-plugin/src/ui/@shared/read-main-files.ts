import type { FileBundle } from "@gyeol-ui/figma-export";
import { REPOSITORY } from "./github-repository.ts";
import { groupEntriesByKnownContent } from "./read-main-files.helper/group-entries-by-known-content.ts";
import {
  type DirectoryEntry,
  toDirectoryEntries,
} from "./read-main-files.helper/to-directory-entries.ts";
import { toMainReadFailureReason } from "./read-main-files.helper/to-main-read-failure-reason.ts";

/** `main`의 파일을 읽은 결과. 읽지 못했으면 사용자에게 보여 줄 이유를 담는다 */
export type MainFiles =
  { ok: true; files: FileBundle } | { ok: false; reason: string };

/**
 * `main`에서 저장소 디렉터리 `dir` 아래의 파일을 `api.github.com`에서 인증 없이 읽어 `dir` 기준 경로 → 내용 묶음으로 돌려준다. 실패해도 던지지 않고 이유를 돌려준다.
 * - `paths`를 주면 그 파일들만 읽는다. 하나라도 없으면 실패다
 * - `paths`를 생략하면 `dir` 바로 아래의 파일을 모두 읽는다(하위 디렉터리는 읽지 않는다). `dir`이 `main`에 없으면 빈 묶음이다
 * - `knownFiles`를 주면 디렉터리 목록의 git blob SHA가 그 내용과 같은 파일은 받지 않고 그 내용을 쓴다. `paths`를 줄 때는 쓰지 않는다
 *
 * 인증 없는 요청은 IP마다 시간당 60번까지다. 목록을 읽을 때 한 번, 받는 파일마다 한 번을 쓴다.
 * 아이콘처럼 파일이 많을 때 `knownFiles`로 내보낸 묶음을 넘기면 `main`과 다른 파일만 받는다. 바뀐 것이 없으면 목록 한 번으로 끝난다.
 */
export async function readMainFiles(
  dir: string,
  options: { paths?: readonly string[]; knownFiles?: FileBundle } = {},
): Promise<MainFiles> {
  try {
    const files =
      options.paths === undefined
        ? await readDirectory({ dir, knownFiles: options.knownFiles ?? {} })
        : await readFiles({ dir, paths: options.paths });
    return { ok: true, files };
  } catch (error) {
    if (error instanceof MainReadError) {
      return { ok: false, reason: error.message };
    }
    // fetch는 네트워크 오류(연결 실패, CORS 거부)일 때만 던진다
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, reason: `GitHub에 연결하지 못했다(${message}).` };
  }
}

/** 디렉터리 바로 아래 파일을 모두 읽는다. `knownFiles`와 바이트까지 같은 파일은 받지 않는다 */
async function readDirectory({
  dir,
  knownFiles,
}: {
  dir: string;
  knownFiles: FileBundle;
}): Promise<Record<string, string>> {
  const entries = await readDirectoryEntries(dir);
  const { known, unknown } = groupEntriesByKnownContent({
    entries,
    knownFiles,
  });
  return { ...known, ...(await readFiles({ dir, paths: unknown })) };
}

/** `dir` 기준 경로의 파일들을 받는다 */
async function readFiles({
  dir,
  paths,
}: {
  dir: string;
  paths: readonly string[];
}): Promise<Record<string, string>> {
  const entries = await Promise.all(
    paths.map(
      async (path) => [path, await readFile(`${dir}/${path}`)] as const,
    ),
  );
  return Object.fromEntries(entries);
}

/** 디렉터리 바로 아래 파일의 이름과 git blob SHA. 디렉터리가 없으면(404) 빈 배열이다. git은 빈 디렉터리를 담지 않는다 */
async function readDirectoryEntries(dir: string): Promise<DirectoryEntry[]> {
  const response = await requestContents({
    repoPath: dir,
    accept: "application/vnd.github+json",
    allowNotFound: true,
  });
  if (response.status === 404) return [];
  const entries = toDirectoryEntries(await response.json());
  if (entries === undefined) {
    throw new MainReadError(`main의 ${dir}이 디렉터리가 아니다.`);
  }
  return entries;
}

/** 파일 하나를 읽는다 */
async function readFile(repoPath: string): Promise<string> {
  // raw 미디어 타입이면 base64로 감싼 JSON 대신 파일 내용을 그대로 받는다
  const response = await requestContents({
    repoPath,
    accept: "application/vnd.github.raw+json",
  });
  return response.text();
}

/**
 * contents API로 `main`의 경로 하나를 요청한다. 실패 응답이면 사용자에게 보여 줄 이유를 담은 {@link MainReadError}를 던진다.
 * `allowNotFound`면 404는 던지지 않고 그대로 돌려준다
 */
async function requestContents({
  repoPath,
  accept,
  allowNotFound = false,
}: {
  repoPath: string;
  accept: string;
  allowNotFound?: boolean;
}): Promise<Response> {
  const response = await fetch(
    `https://api.github.com/repos/${REPOSITORY}/contents/${repoPath}?ref=main`,
    { headers: { Accept: accept } },
  );
  if (!response.ok && !(allowNotFound && response.status === 404)) {
    throw new MainReadError(
      toMainReadFailureReason({
        repoPath,
        status: response.status,
        headers: response.headers,
        now: new Date(),
      }),
    );
  }
  return response;
}

/** GitHub가 실패로 답했을 때 던진다. 메시지가 사용자에게 보여 줄 이유다 */
class MainReadError extends Error {}
