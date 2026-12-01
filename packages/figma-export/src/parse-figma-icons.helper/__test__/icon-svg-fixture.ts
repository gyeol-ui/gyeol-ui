import { parseIconSvg, type IconSvg } from "../parse-icon-svg.ts";

/**
 * SVG 문자열을 검사 함수의 입력(`IconSvg`)으로 읽는다. 파일 이름은 `icon.svg`다. 읽지 못하면 던진다.
 * 검사 함수의 테스트가 입력을 문서 트리 대신 SVG 텍스트로 보여 주려고 쓴다.
 * @example
 * toIconSvg('<svg width="24"><path d="M0 0"/></svg>')
 * // { file: "icon.svg", root: { type: "element", name: "svg", attributes: { width: "24" }, children: [{ … name: "path" … }] } }
 */
export function toIconSvg(svg: string): IconSvg {
  const parsed = parseIconSvg({ file: "icon.svg", svg });
  if (!parsed.ok) throw new Error(parsed.violation.detail);
  return parsed.icon;
}
