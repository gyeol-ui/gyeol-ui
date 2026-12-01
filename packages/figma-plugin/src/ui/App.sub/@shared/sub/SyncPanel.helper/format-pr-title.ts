import type { SyncTarget } from "../../type/sync-target.type.ts";

/** 동기화 PR의 타입. workflow는 `feat`과 `fix`만 받는다 */
export type PrType = "feat" | "fix";

/** PR 제목을 동기화 대상 scope(`tokens`, `icons`)의 Conventional Commit으로 쓴다. `breaking`이면 scope 뒤에 `!`를 붙인다 */
export const formatPrTitle = ({
  scope,
  type,
  breaking,
  description,
}: {
  scope: SyncTarget["scope"];
  type: PrType;
  breaking: boolean;
  description: string;
}): string => `${type}(${scope})${breaking ? "!" : ""}: ${description.trim()}`;
