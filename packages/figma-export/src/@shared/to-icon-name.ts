/** Icon 파일 이름에서 `.svg`를 떼어 Icon 이름으로 바꾼다. 예: `chevron-down.svg` → `chevron-down` */
export const toIconName = (file: string): string => file.replace(/\.svg$/, "");
