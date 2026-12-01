/**
 * 삭제된 것(토큰, Icon)이 있는데 `!`를 붙이지 않았으면 붙이라는 안내를 돌려준다. 붙이지 않아도 동기화는 막지 않는다.
 * 이름을 바꾼 것도 삭제 하나와 추가 하나로 보이므로 삭제 개수만 본다
 */
export const findBreakingHint = ({
  noun,
  removedCount,
  breaking,
}: {
  /** 동기화 단위의 이름. 예: `토큰`, `Icon` */
  noun: string;
  removedCount: number;
  breaking: boolean;
}): string | undefined =>
  removedCount > 0 && !breaking
    ? `삭제된 ${noun}이 ${removedCount}개 있다. ${noun}을 지우거나 이름을 바꾸면 쓰는 코드가 깨지므로 !를 붙인다.`
    : undefined;
