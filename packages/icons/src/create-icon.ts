import {
  createElement,
  forwardRef,
  type ForwardRefExoticComponent,
  type ReactElement,
  type RefAttributes,
  type SVGProps,
} from "react";

/**
 * Icon 컴포넌트(React)의 props. 나머지 SVG 속성은 루트 `<svg>`에 그대로 넘긴다.
 * 크기는 `size`로만, 접근성 속성은 `label`로만 정하므로 `width`, `height`, `role`, `aria-hidden`, `aria-label`, `focusable`은 받지 않는다
 */
export interface IconProps extends Omit<
  SVGProps<SVGSVGElement>,
  | "ref"
  | "children"
  | "color"
  | "strokeWidth"
  | "width"
  | "height"
  | "role"
  | "aria-hidden"
  | "aria-label"
  | "focusable"
> {
  /** `width`와 `height`. 기본값 `1em`이라 주변 글자 크기를 따른다. 예: `16`, `"1.5rem"` */
  size?: number | string;
  /** 스크린 리더가 읽을 이름. 없으면 장식용으로 보고 보조 기술에서 숨긴다 */
  label?: string;
}

/** {@link createIcon}이 만드는 Icon 컴포넌트(React) */
export type IconComponent = ForwardRefExoticComponent<
  IconProps & RefAttributes<SVGSVGElement>
>;

/**
 * 루트 `<svg>` 아래 요소 하나. `[요소 이름, React 속성, 자식 요소]`다.
 * @example
 * ["path", { d: "m6 9 6 6 6-6", stroke: "currentColor", strokeWidth: "2" }]
 */
export type IconElement = readonly [
  name: string,
  attributes: Readonly<Record<string, string>>,
  children?: readonly IconElement[],
];

/**
 * Icon 하나의 모양(정리한 SVG의 요소 목록)을 받아 Icon 컴포넌트(React)를 만든다. 공통 동작은 모두 여기에 있다.
 * - 크기는 `size`(기본 `1em`)로 정한다. `className`으로 정해도 된다
 * - `label`이 없으면 `aria-hidden="true"`, `focusable="false"`를 붙이고, 있으면 `role="img"`, `aria-label`을 붙인다
 * - `className`, 나머지 SVG 속성, ref는 루트 `<svg>`에 넘긴다. 나머지 속성은 크기와 접근성 속성보다 먼저 펼쳐서 이 둘을 덮지 못한다
 * @example
 * const ChevronDownIcon = createIcon({
 *   name: "ChevronDownIcon",
 *   attributes: { fill: "none", viewBox: "0 0 24 24" },
 *   children: [["path", { d: "m6 9 6 6 6-6", stroke: "currentColor" }]],
 * });
 */
export function createIcon({
  name,
  attributes,
  children,
}: {
  /** React DevTools에 보일 컴포넌트 이름. 예: `ChevronDownIcon` */
  name: string;
  /** 루트 `<svg>`의 속성. 예: `{ fill: "none", viewBox: "0 0 24 24" }` */
  attributes: Readonly<Record<string, string>>;
  children: readonly IconElement[];
}): IconComponent {
  const Icon = forwardRef<SVGSVGElement, IconProps>(
    ({ size = "1em", label, ...rest }, ref) =>
      createElement(
        "svg",
        {
          xmlns: "http://www.w3.org/2000/svg",
          ...attributes,
          ...rest,
          width: size,
          height: size,
          ...(label
            ? { role: "img", "aria-label": label }
            : { "aria-hidden": "true", focusable: "false" }),
          ref,
        },
        ...children.map((element) => renderElement(element)),
      ),
  );
  Icon.displayName = name;
  return Icon;
}

/** 자식을 가변 인자로 넘기므로 React가 key를 요구하지 않는다 */
function renderElement([
  name,
  attributes,
  children = [],
]: IconElement): ReactElement {
  return createElement(
    name,
    attributes,
    ...children.map((child) => renderElement(child)),
  );
}
