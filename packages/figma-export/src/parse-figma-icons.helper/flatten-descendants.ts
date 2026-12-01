import type { XastElement } from "svgo/browser";

/** 요소 아래의 모든 요소를 문서 순서로 펼친다. 요소 자신은 넣지 않는다 */
export const flattenDescendants = (element: XastElement): XastElement[] =>
  element.children.flatMap((child) =>
    child.type === "element" ? [child, ...flattenDescendants(child)] : [],
  );
