import { describe, expect, it } from "vitest";
import { checkIconName } from "./check-icon-name.ts";

describe(checkIconName.name, () => {
  it("kebab-case에 .svg를 붙인 이름은 통과한다", () => {
    // given, when
    const violations = ["chevron-down.svg", "arrow-2.svg"].flatMap((file) =>
      checkIconName(file),
    );

    // then
    expect(violations).toEqual([]);
  });

  it("대문자, _, 폴더가 있거나, 숫자로 시작하거나, .svg가 아닌 이름은 icon-name 위반을 돌려준다", () => {
    // given, when
    const violations = [
      "ChevronDown.svg",
      "chevron_down.svg",
      "arrows/chevron-down.svg",
      "2fa.svg",
      "chevron-down.png",
    ].flatMap((file) => checkIconName(file));

    // then
    expect(violations.map(({ file, rule }) => `${file} ${rule}`)).toEqual([
      "ChevronDown.svg icon-name",
      "chevron_down.svg icon-name",
      "arrows/chevron-down.svg icon-name",
      "2fa.svg icon-name",
      "chevron-down.png icon-name",
    ]);
  });
});
