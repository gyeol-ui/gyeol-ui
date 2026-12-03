import type { FileBundle } from "@gyeol-ui/figma-export";
import { REPOSITORY } from "./github-repository.ts";
import {
  toDirectoryFileNames,
  toMainReadFailureReason,
} from "./read-main-files.helper.ts";

/** `main`의 파일을 읽은 결과. 읽지 못했으면 사용자에게 보여 줄 이유를 담는다 */
export type MainFiles =
  { ok: true; files: FileBundle } | { ok: false; reason: string };

/**
 * `main`에서 저장소 디렉터리 `dir` 아래의 파일을 `api.github.com`에서 PAT로 읽어 `dir` 기준 경로 → 내용 묶음으로 돌려준다. 실패해도 던지지 않고 이유를 돌려준다.
 * - `paths`를 주면 그 파일들만 읽는다. 하나라도 없으면 실패다
 * - `optionalPaths`의 파일은 있으면 읽고, 없으면 묶음에서 뺀다
 * - `paths`를 생략하면 `dir` 바로 아래의 파일을 모두 읽는다(하위 디렉터리는 읽지 않는다). `dir`이 `main`에 없으면 빈 묶음이다. git은 빈 디렉터리를 담지 않으므로 첫 동기화 전에는 디렉터리가 없을 수 있다
 *
 * 동기화에 쓰는 PAT로 읽는다. 공개 저장소는 Actions 권한만 가진 PAT로도 읽히고, 비공개 저장소는 Contents 읽기 권한이 필요하다.
 * 인증한 요청은 시간당 5,000번까지라 파일마다 한 번씩 받아도 한도에 걸릴 일이 거의 없다.
 */
export async function readMainFiles({
  dir,
  pat,
  paths,
  optionalPaths = [],
}: {
  dir: string;
  pat: string;
  paths?: readonly string[];
  optionalPaths?: readonly string[];
}): Promise<MainFiles> {
  try {
    const names = paths ?? (await readDirectoryFileNames({ dir, pat }));
    const read = ({
      path,
      allowNotFound,
    }: {
      path: string;
      allowNotFound: boolean;
    }) =>
      readFile({ repoPath: `${dir}/${path}`, pat, allowNotFound }).then(
        (content) => [path, content] as const,
      );
    const entries = await Promise.all([
      ...names.map((path) => read({ path, allowNotFound: false })),
      ...optionalPaths.map((path) => read({ path, allowNotFound: true })),
    ]);
    return {
      ok: true,
      files: Object.fromEntries(
        entries.filter(
          (entry): entry is readonly [string, string] => entry[1] !== undefined,
        ),
      ),
    };
  } catch (error) {
    if (error instanceof MainReadError) {
      return { ok: false, reason: error.message };
    }
    // fetch는 네트워크 오류(연결 실패, CORS 거부)일 때만 던진다
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, reason: `GitHub에 연결하지 못했다(${message}).` };
  }
}

/** 디렉터리 바로 아래 파일의 이름. 디렉터리가 없으면(404) 빈 배열이다 */
async function readDirectoryFileNames({
  dir,
  pat,
}: {
  dir: string;
  pat: string;
}): Promise<string[]> {
  const response = await requestContents({
    repoPath: dir,
    pat,
    accept: "application/vnd.github+json",
    allowNotFound: true,
  });
  if (response.status === 404) return [];
  const names = toDirectoryFileNames(await response.json());
  if (names === undefined) {
    throw new MainReadError(`main의 ${dir}이 디렉터리가 아니다.`);
  }
  return names;
}

/** 파일 하나를 읽는다. `allowNotFound`면 파일이 없을 때(404) `undefined`다 */
async function readFile({
  repoPath,
  pat,
  allowNotFound,
}: {
  repoPath: string;
  pat: string;
  allowNotFound: boolean;
}): Promise<string | undefined> {
  // raw 미디어 타입이면 base64로 감싼 JSON 대신 파일 내용을 그대로 받는다
  const response = await requestContents({
    repoPath,
    pat,
    accept: "application/vnd.github.raw+json",
    allowNotFound,
  });
  if (response.status === 404) return undefined;
  return response.text();
}

/**
 * contents API로 `main`의 경로 하나를 요청한다. 실패 응답이면 사용자에게 보여 줄 이유를 담은 {@link MainReadError}를 던진다.
 * `allowNotFound`면 404는 던지지 않고 그대로 돌려준다
 */
async function requestContents({
  repoPath,
  pat,
  accept,
  allowNotFound = false,
}: {
  repoPath: string;
  pat: string;
  accept: string;
  allowNotFound?: boolean;
}): Promise<Response> {
  const response = await fetch(
    `https://api.github.com/repos/${REPOSITORY}/contents/${repoPath}?ref=main`,
    { headers: { Accept: accept, Authorization: `Bearer ${pat}` } },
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
