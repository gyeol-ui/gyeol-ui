/** 토큰 변경 PR의 타입. workflow는 `feat`과 `fix`만 받는다 */
export type PrType = "feat" | "fix";

/** PR 제목을 `(tokens)` scope의 Conventional Commit으로 쓴다. `breaking`이면 scope 뒤에 `!`를 붙인다 */
export const formatPrTitle = ({
  type,
  breaking,
  description,
}: {
  type: PrType;
  breaking: boolean;
  description: string;
}): string => `${type}(tokens)${breaking ? "!" : ""}: ${description.trim()}`;

/**
 * 삭제된 토큰이 있는데 `!`를 붙이지 않았으면 붙이라는 안내를 돌려준다. 붙이지 않아도 동기화는 막지 않는다.
 * 이름을 바꾼 토큰도 삭제 하나와 추가 하나로 보이므로 삭제 개수만 본다
 */
export const findBreakingHint = ({
  removedCount,
  breaking,
}: {
  removedCount: number;
  breaking: boolean;
}): string | undefined =>
  removedCount > 0 && !breaking
    ? `삭제된 토큰이 ${removedCount}개 있다. 토큰을 지우거나 이름을 바꾸면 쓰는 코드가 깨지므로 !를 붙인다.`
    : undefined;
