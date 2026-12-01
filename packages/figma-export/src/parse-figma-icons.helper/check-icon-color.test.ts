import { describe, expect, it } from "vitest";
import { checkIconColor } from "./check-icon-color.ts";
import { toIconSvg } from "./__test__/icon-svg-fixture.ts";

describe(checkIconColor.name, () => {
  it("none을 빼고 대소문자를 무시해 색이 하나면 통과한다", () => {
    // given, when
    const violations = checkIconColor(
      toIconSvg(
        '<svg fill="none"><path stroke="#1D4ED8"/><circle fill="#1d4ed8" stroke="none"/></svg>',
      ),
    );

    // then
    expect(violations).toEqual([]);
  });

  it("색이 하나도 없어도 통과한다", () => {
    // given, when
    const violations = checkIconColor(toIconSvg("<svg><path/></svg>"));

    // then
    expect(violations).toEqual([]);
  });

  it("루트와 모든 요소의 fill, stroke에서 색을 처음 나온 순서로 적어 위반 하나를 돌려준다", () => {
    // given, when
    const violations = checkIconColor(
      toIconSvg(
        '<svg fill="white"><g stroke="Black"><path fill="#FF0000"/></g><path stroke="black"/></svg>',
      ),
    );

    // then
    expect(violations).toEqual([
      {
        file: "icon.svg",
        path: "",
        rule: "icon-color",
        detail:
          "fill과 stroke에 쓰는 색은 하나여야 한다: white, black, #ff0000",
      },
    ]);
  });
});
