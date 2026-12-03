import { useLayoutEffect, useState } from "react";

/**
 * CSS 변수마다 `<html>`에서 계산된 값을 돌려준다. 키는 CSS 변수 이름이다.
 *
 * 페인트 전에 읽어 첫 화면에 빈 값이 보이지 않게 한다. color scheme이 바뀌면
 * (OS의 `prefers-color-scheme`, `<html>`의 `data-color-scheme`) 다시 읽는다.
 */
export function useComputedValuesFollowingColorScheme(
  cssVariables: readonly string[],
): Record<string, string> {
  const [computedValues, setComputedValues] = useState<Record<string, string>>(
    {},
  );

  // 호출할 때마다 새 배열이 와도 이름이 같으면 다시 구독하지 않도록 문자열로 비교한다
  const cssVariablesKey = cssVariables.join("\n");

  useLayoutEffect(() => {
    const names = cssVariablesKey === "" ? [] : cssVariablesKey.split("\n");
    const readAll = (): void => {
      setComputedValues(
        Object.fromEntries(
          names.map((name) => [name, readComputedValue(name)]),
        ),
      );
    };
    readAll();

    const darkQuery = matchMedia("(prefers-color-scheme: dark)");
    darkQuery.addEventListener("change", readAll);
    const observer = new MutationObserver(readAll);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-color-scheme"],
    });

    return () => {
      darkQuery.removeEventListener("change", readAll);
      observer.disconnect();
    };
  }, [cssVariablesKey]);

  return computedValues;
}

/** `<html>`에서 CSS 변수의 계산된 값을 읽는다 */
function readComputedValue(cssVariable: string): string {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(cssVariable)
    .trim();
}
