import type { Violation } from "../@shared/violation.ts";
import type { IconSvg } from "./parse-icon-svg.ts";

/** 루트 `<svg>`의 `width`, `height`는 `24`이고 `viewBox`는 `0 0 24 24`다. Figma에서 24×24 프레임으로 그린 Icon이다 */
export function checkIconSize({ file, root }: IconSvg): Violation[] {
  const { width, height, viewBox } = root.attributes;
  const isValid =
    width === "24" &&
    height === "24" &&
    viewBox
      ?.trim()
      .split(/[\s,]+/)
      .join(" ") === "0 0 24 24";
  if (isValid) return [];
  const actual = Object.entries({ width, height, viewBox })
    .map(([name, value]) =>
      value === undefined ? `${name} 없음` : `${name}="${value}"`,
    )
    .filter((text, index) => text !== EXPECTED_PARTS[index])
    .join(", ");
  return [
    {
      file,
      path: "",
      rule: "icon-size",
      detail: `루트 svg는 width="24" height="24" viewBox="0 0 24 24"여야 한다: ${actual}`,
    },
  ];
}

const EXPECTED_PARTS = ['width="24"', 'height="24"', 'viewBox="0 0 24 24"'];
