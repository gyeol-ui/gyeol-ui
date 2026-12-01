/** `Icons` 페이지의 Icon 컴포넌트(Figma) 하나를 내보낸 것. main이 읽어 UI로 보내므로 직렬화할 수 있는 값만 담는다 */
export interface ExportedIcon {
  /** Figma 컴포넌트 이름 그대로. 예: `chevron-down` */
  name: string;
  /** `exportAsync({ format: "SVG_STRING" })`(기본 옵션)로 내보낸 SVG 문자열 그대로 */
  svg: string;
}
