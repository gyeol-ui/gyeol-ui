import type { CSSProperties } from "react";

/** 토큰 표 전체. 표의 글자는 토큰 글꼴이 아니라 시스템 글꼴로 고정해, 토큰 미리보기와 섞이지 않게 한다 */
export const TABLE_STYLE: CSSProperties = {
  width: "100%",
  borderCollapse: "collapse",
  fontFamily: "system-ui, sans-serif",
  fontSize: 14,
  color: "var(--gyeol-fg-default)",
  background: "var(--gyeol-bg-surface)",
};

export const CELL_STYLE: CSSProperties = {
  padding: "12px 16px",
  borderBottom: "1px solid var(--gyeol-border-default)",
  textAlign: "left",
  verticalAlign: "middle",
};

export const CODE_STYLE: CSSProperties = {
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  fontSize: 13,
};
