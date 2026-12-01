import { describe, expect, it } from "vitest";
import { checkIconElement } from "./check-icon-element.ts";
import { toIconSvg } from "./__test__/icon-svg-fixture.ts";

describe(checkIconElement.name, () => {
  it("path, circle, rect, line, polyline, polygon, g만 있으면 통과한다", () => {
    // given, when
    const violations = checkIconElement(
      toIconSvg(
        "<svg><g><path/><circle/><rect/></g><line/><polyline/><polygon/></svg>",
      ),
    );

    // then
    expect(violations).toEqual([]);
  });

  it("허용하지 않는 요소 이름을 처음 나온 순서로 한 번씩 적어 위반 하나를 돌려준다", () => {
    // given, when
    const violations = checkIconElement(
      toIconSvg(
        '<svg><mask id="m"><rect/></mask><text>A</text><g><text>B</text><image/></g></svg>',
      ),
    );

    // then
    expect(violations).toEqual([
      {
        file: "icon.svg",
        path: "",
        rule: "icon-element",
        detail:
          "허용하는 요소는 path, circle, rect, line, polyline, polygon, g뿐이다: mask, text, image",
      },
    ]);
  });
});
