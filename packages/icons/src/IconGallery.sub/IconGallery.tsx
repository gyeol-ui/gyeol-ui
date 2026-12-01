import type { ReactNode } from "react";
import type { IconComponent } from "../create-icon.ts";

/** 모든 Icon을 이름과 함께 격자로 보인다. `size`, `label`, `className`은 모든 Icon에 똑같이 넘긴다 */
export function IconGallery({
  icons,
  size,
  label,
  className,
}: {
  /** `[컴포넌트 이름, Icon 컴포넌트]` 목록 */
  icons: readonly (readonly [name: string, Icon: IconComponent])[];
  size: number;
  label: string;
  className: string;
}): ReactNode {
  if (icons.length === 0) {
    return (
      <p style={{ ...TEXT_STYLE, margin: 0 }}>
        아직 Icon이 없다. Figma 플러그인의 아이콘 내보내기로 동기화하면 여기에
        보인다.
      </p>
    );
  }
  return (
    <>
      <style>{COLOR_CLASSES}</style>
      <ul
        style={{
          ...TEXT_STYLE,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
          gap: 8,
          margin: 0,
          padding: 0,
          listStyle: "none",
        }}
      >
        {icons.map(([name, Icon]) => (
          <li
            key={name}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              padding: 16,
              border: "1px solid var(--gyeol-border-default)",
              borderRadius: "var(--gyeol-radius-md)",
            }}
          >
            <Icon
              size={size}
              className={className}
              {...(label ? { label } : {})}
            />
            <code style={{ fontSize: 12 }}>{name}</code>
          </li>
        ))}
      </ul>
    </>
  );
}

const TEXT_STYLE = {
  fontFamily: "system-ui, sans-serif",
  fontSize: 14,
  color: "var(--gyeol-fg-default)",
};

/**
 * `className` control로 색을 바꿔 보려고, Tailwind 유틸리티(ADR-0005)와 같은 이름의 클래스를 이 스토리 안에서만 정의한다.
 * 이 패키지는 다른 gyeol-ui 패키지에 의존하지 않아 `@gyeol-ui/tailwind`를 쓰지 않는다.
 */
const COLOR_CLASSES = `
.text-fg-default { color: var(--gyeol-fg-default); }
.text-fg-muted { color: var(--gyeol-fg-muted); }
`;
