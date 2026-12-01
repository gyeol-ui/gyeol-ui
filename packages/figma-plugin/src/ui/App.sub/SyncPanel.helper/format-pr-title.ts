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
