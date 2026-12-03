import type { CSSProperties, ReactNode } from "react";

/**
 * 범주에 토큰이 하나도 없을 때 보이는 안내.
 * 범주를 먼저 만들고 토큰은 Figma 동기화로 나중에 들어올 수 있어서, 빈 표가 깨진 화면으로 보이지 않게 알린다.
 */
export function EmptyCategoryNotice(): ReactNode {
  return (
    <p style={EMPTY_STYLE}>
      아직 이 범주의 토큰이 없습니다. Figma에서 동기화하면 나타납니다.
    </p>
  );
}

const EMPTY_STYLE: CSSProperties = {
  margin: 0,
  padding: "12px 16px",
  fontFamily: "system-ui, sans-serif",
  fontSize: 14,
  color: "var(--gyeol-fg-muted)",
};
