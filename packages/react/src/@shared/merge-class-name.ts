import { cn } from "./cn.ts";

/**
 * Base UI Part에 넘길 `className` 함수를 만든다. 사용자의 `className`이 함수면 state로 먼저 풀고, 컴포넌트 클래스 뒤에 병합한다.
 * `cn(base, className)`에 함수를 그대로 넣으면 타입 검사를 통과한 채 런타임에 사라지기 때문이다.
 *
 * @example
 * mergeClassName("p-4", "p-2")({}); // "p-2"
 * mergeClassName("p-4", (state) => (state.disabled ? "opacity-50" : undefined))({ disabled: true }); // "p-4 opacity-50"
 */
export function mergeClassName<State>(
  base: string,
  className: string | ((state: State) => string | undefined) | undefined,
): (state: State) => string {
  return (state) =>
    cn(base, typeof className === "function" ? className(state) : className);
}
