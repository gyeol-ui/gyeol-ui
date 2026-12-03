/** Style 파일에 둘 수 있는 토큰 타입. Style 토큰 경로의 첫 조각도 이 이름이다(`typography.body.md`, `shadow.raised`) */
export const STYLE_TYPES = ["typography", "shadow"] as const;

export type StyleType = (typeof STYLE_TYPES)[number];

/** Style 타입마다 경로에서 타입 뒤에 오는 조각의 이름. Figma의 Style 이름이 Text Style은 `body/md`, Effect Style은 `raised`이기 때문이다 */
export const STYLE_PATH_NAMES: Readonly<Record<StyleType, readonly string[]>> =
  {
    typography: ["그룹", "크기"],
    shadow: ["이름"],
  };
