import { describe, expect, it } from "vitest";
import { cn } from "./cn.ts";

describe(cn.name, () => {
  it("글자 스타일 토큰과 글자색 토큰을 둘 다 남긴다", () => {
    // given, when
    const className = cn("text-body-md", "text-fg-default");

    // then
    expect(className).toBe("text-body-md text-fg-default");
  });

  it("겹치는 그림자 토큰은 뒤에 온 사용자 쪽만 남긴다", () => {
    // given, when
    const className = cn("shadow-raised p-4", "shadow-modal");

    // then
    expect(className).toBe("p-4 shadow-modal");
  });

  it("거짓 값은 빼고 조건부 객체의 참인 key만 남긴다", () => {
    // given, when
    const className = cn("p-4", false, undefined, {
      "bg-bg-accent": true,
      "bg-bg-subtle": false,
    });

    // then
    expect(className).toBe("p-4 bg-bg-accent");
  });
});
