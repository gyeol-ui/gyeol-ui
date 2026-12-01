import { optimize, type XastElement, type XastRoot } from "svgo";
import type { IconElement } from "../../../src/create-icon.ts";

/** `createIcon`에 넘길 Icon 하나의 모양 */
export interface IconData {
  /** 루트 `<svg>`의 React 속성. 예: `{ fill: "none", viewBox: "0 0 24 24" }` */
  attributes: Record<string, string>;
  children: IconElement[];
}

/**
 * Figma에서 내보낸 SVG를 SVGO 4로 정리하고, `createIcon`에 넘길 데이터로 바꾼다.
 * - fill과 stroke의 색을 `currentColor`로 바꾼다. `none`은 그대로 둔다
 * - 루트의 `width`, `height`, `xmlns`는 뺀다. 크기는 `createIcon`이 정한다
 * - 속성 이름은 React 이름(camelCase)으로 바꾼다. 예: `stroke-width` → `strokeWidth`
 * @example
 * toIconData('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 9L12 15L18 9" stroke="black"/></svg>')
 * // { attributes: { fill: "none", viewBox: "0 0 24 24" }, children: [["path", { stroke: "currentColor", d: "m6 9 6 6 6-6" }]] }
 */
export function toIconData(svg: string): IconData {
  let document: XastRoot | undefined;
  optimize(svg, {
    plugins: [
      "preset-default",
      "removeDimensions",
      "removeXMLNS",
      "convertStyleToAttrs",
      { name: "convertColors", params: { currentColor: true } },
      {
        // SVGO가 정리한 결과를 문자열이 아니라 문서 트리로 꺼낸다. 마지막 플러그인이라 정리가 끝난 트리다
        name: "capture-document",
        fn: (root) => {
          document = root;
        },
      },
    ],
  });
  const root = document?.children.find(
    (child): child is XastElement => child.type === "element",
  );
  if (root === undefined)
    throw new Error("SVGO가 정리한 SVG에 루트 요소가 없다");
  return {
    attributes: toReactAttributes(root.attributes),
    children: toIconElements(root.children),
  };
}

function toIconElements(children: XastRoot["children"]): IconElement[] {
  return children
    .filter((child): child is XastElement => child.type === "element")
    .map((element) => {
      const attributes = toReactAttributes(element.attributes);
      const nested = toIconElements(element.children);
      return nested.length > 0
        ? [element.name, attributes, nested]
        : [element.name, attributes];
    });
}

const toReactAttributes = (
  attributes: Record<string, string>,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(attributes).map(([name, value]) => [
      toReactAttributeName(name),
      value,
    ]),
  );

/** `stroke-width` → `strokeWidth`. 검사 규칙이 허용하는 요소의 속성은 이 규칙으로 React 이름이 된다 */
const toReactAttributeName = (name: string): string =>
  name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
