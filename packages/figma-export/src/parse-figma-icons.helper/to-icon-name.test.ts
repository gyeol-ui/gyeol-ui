import { describe, expect, it } from "vitest";
import { toIconName } from "./to-icon-name.ts";

describe(toIconName.name, () => {
  it("파일 이름 끝의 .svg를 뗀다", () => {
    // given, when
    const name = toIconName("chevron-down.svg");

    // then
    expect(name).toBe("chevron-down");
  });
});
