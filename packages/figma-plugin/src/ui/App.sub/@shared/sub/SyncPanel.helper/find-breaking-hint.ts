import type { SyncTarget } from "../../type/sync-target.type.ts";

/**
 * 삭제된 것(토큰, Icon)이 있는데 `!`를 붙이지 않았으면 붙이라는 안내를 돌려준다. 붙이지 않아도 동기화는 막지 않는다.
 * 이름을 바꾼 것도 삭제 하나와 추가 하나로 보이므로 삭제 개수만 본다
 */
export const findBreakingHint = ({
  scope,
  removedCount,
  breaking,
}: {
  scope: SyncTarget["scope"];
  removedCount: number;
  breaking: boolean;
}): string | undefined => {
  if (removedCount === 0 || breaking) return undefined;
  const unit = UNIT_NAMES[scope];
  return `삭제된 ${unit}이 ${removedCount}개 있다. ${unit}을 지우거나 이름을 바꾸면 쓰는 코드가 깨지므로 !를 붙인다.`;
};

/** 동기화 대상마다 안내 문구에 쓰는 단위 이름. 문구의 조사(이/을)가 맞도록 모두 받침으로 끝난다 */
const UNIT_NAMES: Record<SyncTarget["scope"], string> = {
  tokens: "토큰",
  icons: "아이콘",
};
