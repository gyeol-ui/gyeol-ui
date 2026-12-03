import { cleanup, render } from "@testing-library/react";
import {
  cloneElement,
  createElement,
  createRef,
  type ReactElement,
  type Ref,
} from "react";
import { afterEach, describe, expect, it } from "vitest";

/**
 * 모든 Part가 지키는 약속을 검사하는 `describe`와 `it`을 만든다. `.test.tsx`에서 Part마다 한 번 부른다.
 * Part의 바깥 요소는 그린 container의 첫 자식으로 찾는다. 각 `it`이 끝나면 그린 것을 document에서 지운다(`afterEach(cleanup)`).
 *
 * @example
 * describeConformance({ element: <FixtureButton />, refInstanceof: HTMLButtonElement });
 * // describe("<FixtureButton /> conformance")
 * //   it("ref를 바깥 요소로 넘긴다")                         ref.current가 refInstanceof의 인스턴스다
 * //   it("나머지 props를 바깥 요소로 넘긴다")                 id, data-*가 DOM에 있다
 * //   it("문자열 className을 컴포넌트 클래스와 병합한다")      컴포넌트 클래스와 사용자 클래스가 함께 있다
 * //   it("함수형 className을 state로 풀어 병합한다")           state 객체를 받아 돌려준 클래스가 컴포넌트 클래스와 함께 있다
 * //   it("render prop이 그린 요소에 props와 ref를 넘긴다")     render가 그린 요소에 컴포넌트 클래스와 ref가 있다
 */
export function describeConformance({
  element,
  refInstanceof,
}: {
  element: ReactElement<ConformanceProps>;
  refInstanceof: abstract new () => Element;
}): void {
  describe(`<${readDisplayName(element)} /> conformance`, () => {
    afterEach(cleanup);

    it("ref를 바깥 요소로 넘긴다", () => {
      // given
      const ref = createRef<Element>();

      // when
      const { container } = render(cloneElement(element, { ref }));

      // then
      expect(ref.current).toBeInstanceOf(refInstanceof);
      expect(ref.current).toBe(container.firstElementChild);
    });

    it("나머지 props를 바깥 요소로 넘긴다", () => {
      // given, when
      const root = renderRoot(
        cloneElement(element, {
          id: "conformance-id",
          "data-conformance": "rest",
        }),
      );

      // then
      expect(root).toHaveProperty("id", "conformance-id");
      expect(root.getAttribute("data-conformance")).toBe("rest");
    });

    it("문자열 className을 컴포넌트 클래스와 병합한다", () => {
      // given
      const { classes: baseClasses } = readDefaultRoot(element);

      // when
      const root = renderRoot(
        cloneElement(element, { className: "conformance-class" }),
      );

      // then
      expect(readClasses(root)).toEqual([...baseClasses, "conformance-class"]);
    });

    it("함수형 className을 state로 풀어 병합한다", () => {
      // given
      const { classes: baseClasses } = readDefaultRoot(element);
      const receivedStates: unknown[] = [];

      // when
      const root = renderRoot(
        cloneElement(element, {
          className: (state: unknown) => {
            receivedStates.push(state);
            return "conformance-state-class";
          },
        }),
      );

      // then
      expect(receivedStates.length).toBeGreaterThan(0);
      expect(
        receivedStates.every(
          (state) => typeof state === "object" && state !== null,
        ),
      ).toBe(true);
      expect(readClasses(root)).toEqual([
        ...baseClasses,
        "conformance-state-class",
      ]);
    });

    // 태그는 기본과 같게 둔다. 다른 태그로 바꾸면 Part마다 필요한 prop(Button의 nativeButton 등)이 달라진다
    it("render prop이 그린 요소에 props와 ref를 넘긴다", () => {
      // given
      const { localName, classes: baseClasses } = readDefaultRoot(element);
      const ref = createRef<Element>();

      // when
      const root = renderRoot(
        cloneElement(element, {
          ref,
          render: (props: object) =>
            createElement(localName, {
              ...props,
              "data-conformance-render": "",
            }),
        }),
      );

      // then
      expect(root.hasAttribute("data-conformance-render")).toBe(true);
      expect(readClasses(root)).toEqual(baseClasses);
      expect(ref.current).toBe(root);
    });
  });
}

/** 검사하려고 Part에 넘기는 props. 모든 Part가 받는다 */
type ConformanceProps = {
  ref?: Ref<Element>;
  id?: string;
  "data-conformance"?: string;
  className?: string | ((state: never) => string | undefined) | undefined;
  render?: unknown;
};

function readDisplayName(element: ReactElement): string {
  const { type } = element;
  if (typeof type === "string") return type;
  if ("name" in type && typeof type.name === "string" && type.name !== "")
    return type.name;
  // forwardRef가 돌려준 객체는 감싼 함수의 이름을 render.name에 둔다
  if ("render" in type && typeof type.render === "function")
    return type.render.name;
  return "Part";
}

function renderRoot(element: ReactElement): Element {
  const root = render(element).container.firstElementChild;
  if (root === null)
    throw new Error("Part가 container 안에 요소를 그리지 않았다");
  return root;
}

/** 아무 props 없이 그린 바깥 요소의 태그와 클래스를 읽고, 그린 것은 지운다 */
function readDefaultRoot(element: ReactElement): {
  localName: string;
  classes: string[];
} {
  const root = renderRoot(element);
  const defaultRoot = { localName: root.localName, classes: readClasses(root) };
  cleanup();
  return defaultRoot;
}

function readClasses(element: Element): string[] {
  return [...element.classList];
}
