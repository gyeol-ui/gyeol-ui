import { describe, expect, it } from "vitest";
import { mergeClassName } from "./merge-class-name.ts";

describe(mergeClassName.name, () => {
  it("문자열 className을 컴포넌트 클래스 뒤에 병합한다", () => {
    // given
    const resolveClassName = mergeClassName("p-4 text-fg-default", "p-2");

    // when
    const className = resolveClassName({ disabled: false });

    // then
    expect(className).toBe("text-fg-default p-2");
  });

  it("함수형 className은 state를 받아 풀고 병합한다", () => {
    // given
    const resolveClassName = mergeClassName(
      "shadow-raised",
      (state: { disabled: boolean }) =>
        state.disabled ? "shadow-modal" : undefined,
    );

    // when
    const disabledClassName = resolveClassName({ disabled: true });
    const enabledClassName = resolveClassName({ disabled: false });

    // then
    expect(disabledClassName).toBe("shadow-modal");
    expect(enabledClassName).toBe("shadow-raised");
  });

  it("className이 없으면 컴포넌트 클래스만 돌려준다", () => {
    // given
    const resolveClassName = mergeClassName(
      "text-body-md text-fg-default",
      undefined,
    );

    // when
    const className = resolveClassName({});

    // then
    expect(className).toBe("text-body-md text-fg-default");
  });
});
