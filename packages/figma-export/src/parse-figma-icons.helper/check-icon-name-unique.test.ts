import { describe, expect, it } from "vitest";
import {
  checkIconNameUnique,
  toIconComponentName,
} from "./check-icon-name-unique.ts";

describe(checkIconNameUnique.name, () => {
  it("React 컴포넌트 이름이 겹치는 파일마다 겹치는 파일을 모두 적어 알린다", () => {
    // given, when
    const violations = checkIconNameUnique([
      "arrow-2.svg",
      "check.svg",
      "arrow2.svg",
    ]);

    // then
    expect(violations).toEqual([
      {
        file: "arrow-2.svg",
        path: "",
        rule: "icon-name-unique",
        detail:
          "React 컴포넌트 이름 Arrow2Icon이 arrow-2.svg, arrow2.svg에서 겹친다",
      },
      {
        file: "arrow2.svg",
        path: "",
        rule: "icon-name-unique",
        detail:
          "React 컴포넌트 이름 Arrow2Icon이 arrow-2.svg, arrow2.svg에서 겹친다",
      },
    ]);
  });
});

describe(toIconComponentName.name, () => {
  it("kebab-case 칸마다 첫 글자를 대문자로 바꿔 잇고 Icon을 붙인다", () => {
    // given, when
    const names = ["chevron-down.svg", "x.svg", "arrow-2.svg"].map(
      toIconComponentName,
    );

    // then
    expect(names).toEqual(["ChevronDownIcon", "XIcon", "Arrow2Icon"]);
  });
});
