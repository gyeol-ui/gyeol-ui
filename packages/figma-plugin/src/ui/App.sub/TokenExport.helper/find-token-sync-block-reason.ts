import type { TokenExportState } from "./token-export-state.type.ts";

/** 동기화를 막아야 하면 사용자에게 보여 줄 이유를, `main`과 다른 토큰이 있어 동기화할 수 있으면 `undefined`를 돌려준다 */
export const findTokenSyncBlockReason = (
  state: TokenExportState,
): string | undefined =>
  state.status === "changed" ? undefined : SYNC_BLOCK_REASONS[state.status];

/** 상태마다 동기화를 막는 이유. 상태를 더하면 여기서 타입 오류가 나서 이유를 빠뜨리지 않는다 */
const SYNC_BLOCK_REASONS: Record<
  Exclude<TokenExportState["status"], "changed">,
  string
> = {
  unchanged: "main과 다른 토큰이 없다.",
  invalid: "규칙 위반을 Figma에서 고친 뒤 다시 읽는다.",
  "main-unavailable": "main과 비교하지 못했다.",
  failed: "Variables나 Style을 내보낼 수 없다.",
  reading: "Variables와 Style을 읽는 중이다.",
  "needs-pat": "PAT를 먼저 저장한다.",
  comparing: "main과 비교하는 중이다.",
};
