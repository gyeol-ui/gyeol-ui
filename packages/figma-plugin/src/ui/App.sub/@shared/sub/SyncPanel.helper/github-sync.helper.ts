import { REPOSITORY } from "../../helper/github-repository.ts";

/** 실패한 GitHub 응답 */
export interface GitHubFailure {
  status: number;
  /** JSON으로 읽은 응답 본문. JSON이 아니면 `undefined`다 */
  body: unknown;
}

/** PAT 확인에 실패한 GitHub 응답을 사용자에게 보여 줄 이유로 바꾼다. 401이면 다시 입력하라고, 404면 PAT의 저장소 접근과 권한을 확인하라고 안내한다 */
export function toPatCheckFailureReason({
  status,
  body,
}: GitHubFailure): string {
  const suffix = formatGitHubMessage(body);
  if (status === 401) {
    return `PAT가 틀렸거나 만료됐다. 새 PAT를 다시 입력한다${suffix}.`;
  }
  // fine-grained PAT에 저장소 접근이 없으면 403이 아니라 404가 온다
  if (status === 404) {
    return `PAT로 ${REPOSITORY}의 figma-sync workflow를 찾지 못했다. PAT의 저장소 접근에 ${REPOSITORY}가 있고 Actions 권한이 있는지 확인한다${suffix}.`;
  }
  return `PAT를 확인하다 HTTP ${status} 응답을 받았다${suffix}.`;
}

/** workflow dispatch에 실패한 GitHub 응답을 사용자에게 보여 줄 이유로 바꾼다. 401이면 PAT를 바꾸라고 안내하고, 그 밖에는 GitHub의 메시지를 그대로 보여 준다 */
export function toDispatchFailureReason({
  status,
  body,
}: GitHubFailure): string {
  if (status === 401) {
    return `PAT가 틀렸거나 만료됐다. PAT를 지우고 새 PAT를 입력한다${formatGitHubMessage(body)}.`;
  }
  const message = findGitHubMessage(body);
  const reason = `GitHub가 workflow 실행을 거절했다(HTTP ${status}).`;
  return message === undefined ? reason : `${reason} GitHub: ${message}`;
}

/** dispatch 응답에서 workflow 실행 페이지 링크를 꺼낸다. 응답에 링크가 없으면 그 workflow의 실행 목록 링크를 돌려준다 */
export const toRunUrl = ({
  body,
  workflow,
}: {
  body: unknown;
  /** workflow 이름. 예: `figma-sync-icons` */
  workflow: string;
}): string =>
  isRecord(body) && typeof body.html_url === "string"
    ? body.html_url
    : `https://github.com/${REPOSITORY}/actions/workflows/${workflow}.yml`;

/** PAT 확인에 쓰는 workflow 이름. 같은 PAT가 두 동기화 workflow를 모두 실행하므로 토큰 쪽 하나만 읽는다 */
export const PAT_CHECK_WORKFLOW = "figma-sync";

/** GitHub 오류 응답(`{ message, documentation_url }`)의 `message`를 꺼낸다 */
const findGitHubMessage = (body: unknown): string | undefined =>
  isRecord(body) && typeof body.message === "string" && body.message !== ""
    ? body.message
    : undefined;

/** GitHub의 메시지가 있으면 `(GitHub: 메시지)`로, 없으면 빈 문자열로 쓴다 */
const formatGitHubMessage = (body: unknown): string => {
  const message = findGitHubMessage(body);
  return message === undefined ? "" : `(GitHub: ${message})`;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
