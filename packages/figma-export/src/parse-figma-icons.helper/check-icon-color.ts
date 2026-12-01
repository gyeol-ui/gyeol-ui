import type { Violation } from "../@shared/violation.ts";
import { flattenDescendants } from "./flatten-descendants.ts";
import type { IconSvg } from "./parse-icon-svg.ts";

/**
 * 루트와 모든 요소의 `fill`, `stroke` 속성에 쓰인 색은 하나뿐이다. 빌드가 그 색을 `currentColor`로 바꾸므로 색이 둘이면 구분이 사라진다.
 * 색은 대소문자를 무시하고 문자열로 비교한다. `none`은 색으로 세지 않는다. Figma는 색을 `style`이 아니라 속성으로 내보내므로 `style`은 보지 않는다.
 */
export function checkIconColor({ file, root }: IconSvg): Violation[] {
  const colors = [
    ...new Set(
      [root, ...flattenDescendants(root)]
        .flatMap(({ attributes }) => [attributes.fill, attributes.stroke])
        .filter((value) => value !== undefined)
        .map((value) => value.trim().toLowerCase())
        .filter((value) => value !== "none"),
    ),
  ];
  if (colors.length <= 1) return [];
  return [
    {
      file,
      path: "",
      rule: "icon-color",
      detail: `fill과 stroke에 쓰는 색은 하나여야 한다: ${colors.join(", ")}`,
    },
  ];
}
