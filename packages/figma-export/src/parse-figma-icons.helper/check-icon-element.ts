import type { Violation } from "../@shared/violation.ts";
import { flattenDescendants } from "./flatten-descendants.ts";
import type { IconSvg } from "./parse-icon-svg.ts";

/**
 * 루트 `<svg>` 아래의 요소는 {@link ALLOWED_ELEMENTS}뿐이다. 텍스트, 이미지, gradient, mask, filter, clipPath 등은 단색 Icon으로 그릴 수 없다.
 * 허용하지 않는 요소 이름을 처음 나온 순서로 한 번씩 담아 위반 하나를 돌려준다.
 */
export function checkIconElement({ file, root }: IconSvg): Violation[] {
  const disallowed = [
    ...new Set(
      flattenDescendants(root)
        .map(({ name }) => name)
        .filter((name) => !ALLOWED_ELEMENTS.includes(name)),
    ),
  ];
  if (disallowed.length === 0) return [];
  return [
    {
      file,
      path: "",
      rule: "icon-element",
      detail: `허용하는 요소는 ${ALLOWED_ELEMENTS.join(", ")}뿐이다: ${disallowed.join(", ")}`,
    },
  ];
}

const ALLOWED_ELEMENTS = [
  "path",
  "circle",
  "rect",
  "line",
  "polyline",
  "polygon",
  "g",
];
