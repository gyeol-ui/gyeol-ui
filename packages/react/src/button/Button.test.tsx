import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { describeConformance } from "../__test__/describe-conformance.tsx";
import { Button } from "./index.ts";

afterEach(cleanup);

describe("Button", () => {
  // APG Button 패턴의 Keyboard Interaction 표: Enter와 Space가 버튼을 실행한다
  it.each(["{Enter}", "[Space]"])(
    "포커스한 뒤 %s 키로 실행된다",
    async (key) => {
      // given
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(<Button onClick={onClick}>저장</Button>);
      await user.tab();

      // when
      await user.keyboard(key);

      // then
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "저장" }),
      );
      expect(onClick).toHaveBeenCalledTimes(1);
    },
  );

  it("폼 안에서 눌러도 기본으로 제출하지 않는다", async () => {
    // given
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <Button>취소</Button>
      </form>,
    );

    // when
    await user.click(screen.getByRole("button", { name: "취소" }));

    // then
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('type="submit"이면 폼을 제출한다', async () => {
    // given
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <Button type="submit">제출</Button>
      </form>,
    );

    // when
    await user.click(screen.getByRole("button", { name: "제출" }));

    // then
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  describe("disabled", () => {
    it("탭으로 포커스를 받지 않는다", async () => {
      // given
      const user = userEvent.setup();
      render(
        <>
          <Button disabled>저장</Button>
          <Button>다음</Button>
        </>,
      );

      // when
      await user.tab();

      // then
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "다음" }),
      );
    });

    it("클릭해도 실행되지 않는다", async () => {
      // given
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(
        <Button disabled onClick={onClick}>
          저장
        </Button>,
      );

      // when
      await user.click(screen.getByRole("button", { name: "저장" }));

      // then
      expect(onClick).not.toHaveBeenCalled();
    });

    // disabled만 주면 포커스를 받지 않아 키가 닿지 않는다(위 탭 테스트). 키 경로는 포커스를 남기는 focusableWhenDisabled로 확인한다
    it.each(["{Enter}", "[Space]"])(
      "포커스가 있어도 %s 키로 실행되지 않는다",
      async (key) => {
        // given
        const user = userEvent.setup();
        const onClick = vi.fn();
        render(
          <Button disabled focusableWhenDisabled onClick={onClick}>
            저장
          </Button>,
        );
        await user.tab();

        // when
        await user.keyboard(key);

        // then
        expect(document.activeElement).toBe(
          screen.getByRole("button", { name: "저장" }),
        );
        expect(onClick).not.toHaveBeenCalled();
      },
    );

    it("data-disabled가 붙는다", () => {
      // given, when
      render(<Button disabled>저장</Button>);

      // then
      expect(
        screen
          .getByRole("button", { name: "저장" })
          .hasAttribute("data-disabled"),
      ).toBe(true);
    });
  });

  describe("render와 nativeButton={false}로 다른 요소로 그리면", () => {
    it('role="button"이 붙는다', () => {
      // given, when
      render(
        <Button render={<div />} nativeButton={false}>
          저장
        </Button>,
      );

      // then
      expect(screen.getByRole("button", { name: "저장" }).localName).toBe(
        "div",
      );
    });

    it.each(["{Enter}", "[Space]"])(
      "포커스한 뒤 %s 키로 실행된다",
      async (key) => {
        // given
        const user = userEvent.setup();
        const onClick = vi.fn();
        render(
          <Button render={<div />} nativeButton={false} onClick={onClick}>
            저장
          </Button>,
        );
        await user.tab();

        // when
        await user.keyboard(key);

        // then
        expect(document.activeElement).toBe(
          screen.getByRole("button", { name: "저장" }),
        );
        expect(onClick).toHaveBeenCalledTimes(1);
      },
    );
  });
});

describeConformance({
  element: <Button />,
  refInstanceof: HTMLButtonElement,
});
