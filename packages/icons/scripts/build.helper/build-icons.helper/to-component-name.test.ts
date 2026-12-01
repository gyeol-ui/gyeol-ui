import { describe, expect, it } from "vitest";
import { toComponentName } from "./to-component-name.ts";

describe(toComponentName.name, () => {
  it("kebab-case를 PascalCase로 바꾸고 Icon을 붙인다", () => {
    // given, when
    const name = toComponentName("chevron-down");

    // then
    expect(name).toBe("ChevronDownIcon");
  });

  it("숫자로 된 칸은 그대로 잇는다", () => {
    // given, when
    const name = toComponentName("trash-2");

    // then
    expect(name).toBe("Trash2Icon");
  });
});
