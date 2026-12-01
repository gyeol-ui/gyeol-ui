import { encodeFileBundle, type FileBundle } from "@gyeol-ui/figma-export";
import { REPOSITORY } from "../../helper/github-repository.ts";
import type { SyncWorkflow } from "../../type/sync-target.type.ts";
import {
  type GitHubFailure,
  PAT_CHECK_WORKFLOW,
  toDispatchFailureReason,
  toPatCheckFailureReason,
  toRunUrl,
} from "./github-sync.helper.ts";

/** GitHub 호출의 결과. 실패하면 사용자에게 보여 줄 이유를 담는다 */
export type GitHubResult<T = object> =
  ({ ok: true } & T) | { ok: false; reason: string };

/**
 * PAT로 figma-sync workflow를 읽어 PAT가 유효하고 이 저장소에 접근할 수 있는지 확인한다. 실패해도 던지지 않고 이유를 돌려준다.
 * 같은 PAT가 두 동기화 workflow를 모두 실행하므로 토큰 명령과 아이콘 명령 모두 figma-sync workflow 하나로 확인한다.
 * 읽기는 Actions 읽기 권한만으로 되므로 쓰기 권한까지는 확인하지 못한다. 쓰기 권한이 없으면 dispatch할 때 GitHub의 거절 이유가 보인다
 */
export async function verifyPat(pat: string): Promise<GitHubResult> {
  return requestGitHub({
    pat,
    method: "GET",
    workflow: PAT_CHECK_WORKFLOW,
    path: "",
    toFailureReason: toPatCheckFailureReason,
    toSuccess: () => ({}),
  });
}

/**
 * 파일 묶음과 PR 제목으로 `main`의 동기화 workflow를 실행시킨다. 실패해도 던지지 않고 이유를 돌려준다.
 * 파일은 `encodeFileBundle`로 바꿔 workflow의 `input` 이름으로 보낸다. workflow가 같은 패키지의 `decodeFileBundle`로 되돌린다
 */
export async function dispatchSyncWorkflow({
  pat,
  workflow,
  files,
  title,
}: {
  pat: string;
  workflow: SyncWorkflow;
  files: FileBundle;
  title: string;
}): Promise<GitHubResult<{ runUrl: string }>> {
  let encoded: string;
  try {
    encoded = await encodeFileBundle(files);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, reason: `파일을 압축하지 못했다(${message}).` };
  }
  return requestGitHub({
    pat,
    method: "POST",
    workflow: workflow.name,
    path: "/dispatches",
    // return_run_details가 있으면 204 대신 200과 실행 링크(html_url)를 돌려준다
    body: {
      ref: "main",
      inputs: { [workflow.input]: encoded, title },
      return_run_details: true,
    },
    toFailureReason: toDispatchFailureReason,
    toSuccess: (body) => ({
      runUrl: toRunUrl({ body, workflow: workflow.name }),
    }),
  });
}

/** workflow API(`/repos/{저장소}/actions/workflows/{workflow}.yml{path}`)를 PAT로 부른다 */
async function requestGitHub<T extends object>({
  pat,
  method,
  workflow,
  path,
  body,
  toFailureReason,
  toSuccess,
}: {
  pat: string;
  method: "GET" | "POST";
  /** workflow 이름. `.github/workflows/<workflow>.yml` */
  workflow: string;
  path: string;
  body?: unknown;
  toFailureReason: (response: GitHubFailure) => string;
  toSuccess: (body: unknown) => T;
}): Promise<GitHubResult<T>> {
  let response: Response;
  try {
    response = await fetch(
      `https://api.github.com/repos/${REPOSITORY}/actions/workflows/${workflow}.yml${path}`,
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
