import {
  encodeFigmaTokenFiles,
  type FigmaTokenFiles,
} from "@gyeol-ui/figma-export";
import { REPOSITORY } from "../../@shared/github-repository.ts";
import {
  type GitHubFailure,
  toDispatchFailureReason,
  toPatCheckFailureReason,
  toRunUrl,
  WORKFLOW_FILE,
} from "./github-sync.helper.ts";

/** GitHub 호출의 결과. 실패하면 사용자에게 보여 줄 이유를 담는다 */
export type GitHubResult<T = object> =
  ({ ok: true } & T) | { ok: false; reason: string };

/**
 * PAT로 figma-sync workflow를 읽어 PAT가 유효하고 이 저장소에 접근할 수 있는지 확인한다. 실패해도 던지지 않고 이유를 돌려준다.
 * 읽기는 Actions 읽기 권한만으로 되므로 쓰기 권한까지는 확인하지 못한다. 쓰기 권한이 없으면 dispatch할 때 GitHub의 거절 이유가 보인다
 */
export async function verifyPat(pat: string): Promise<GitHubResult> {
  return requestGitHub({
    pat,
    method: "GET",
    path: "",
    toFailureReason: toPatCheckFailureReason,
    toSuccess: () => ({}),
  });
}

/**
 * 파일 묶음과 PR 제목으로 `main`의 figma-sync workflow를 실행시킨다. 실패해도 던지지 않고 이유를 돌려준다.
 * 파일은 `encodeFigmaTokenFiles`로 바꿔 보낸다. workflow가 같은 패키지의 `decodeFigmaTokenFiles`로 되돌린다
 */
export async function dispatchFigmaSync({
  pat,
  files,
  title,
}: {
  pat: string;
  files: FigmaTokenFiles;
  title: string;
}): Promise<GitHubResult<{ runUrl: string }>> {
  let tokens: string;
  try {
    tokens = await encodeFigmaTokenFiles(files);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, reason: `토큰 파일을 압축하지 못했다(${message}).` };
  }
  return requestGitHub({
    pat,
    method: "POST",
    path: "/dispatches",
    // return_run_details가 있으면 204 대신 200과 실행 링크(html_url)를 돌려준다
    body: { ref: "main", inputs: { tokens, title }, return_run_details: true },
    toFailureReason: toDispatchFailureReason,
    toSuccess: (body) => ({ runUrl: toRunUrl(body) }),
  });
}

/** figma-sync workflow API(`/repos/{저장소}/actions/workflows/figma-sync.yml{path}`)를 PAT로 부른다 */
async function requestGitHub<T extends object>({
  pat,
  method,
  path,
  body,
  toFailureReason,
  toSuccess,
}: {
  pat: string;
  method: "GET" | "POST";
  path: string;
  body?: unknown;
  toFailureReason: (response: GitHubFailure) => string;
  toSuccess: (body: unknown) => T;
}): Promise<GitHubResult<T>> {
  let response: Response;
  try {
    response = await fetch(
      `https://api.github.com/repos/${REPOSITORY}/actions/workflows/${WORKFLOW_FILE}${path}`,
      {
        method,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${pat}`,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? null : JSON.stringify(body),
      },
    );
  } catch (error) {
    // fetch는 네트워크 오류(연결 실패, CORS 거부)일 때만 던진다
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, reason: `GitHub에 연결하지 못했다(${message}).` };
  }
  const json: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    return {
      ok: false,
      reason: toFailureReason({ status: response.status, body: json }),
    };
  }
  return { ok: true, ...toSuccess(json) };
}
