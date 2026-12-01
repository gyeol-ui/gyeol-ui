import { describe, expect, it } from "vitest";
import { checkIconSize } from "./check-icon-size.ts";
import { toIconSvg } from "./__test__/icon-svg-fixture.ts";

describe(checkIconSize.name, () => {
  it("width, height가 24이고 viewBox가 0 0 24 24면 통과한다. viewBox의 쉼표와 공백 차이는 무시한다", () => {
    // given, when
    const violations = checkIconSize(
      toIconSvg('<svg width="24" height="24" viewBox="0,0, 24  24"/>'),
    );

    // then
    expect(violations).toEqual([]);
  });

  it("틀리거나 없는 속성만 적어 icon-size 위반 하나를 돌려준다", () => {
    // given, when
    const violations = checkIconSize(
      toIconSvg('<svg width="24" height="24px"/>'),
    );

    // then
    expect(violations).toEqual([
      {
        file: "icon.svg",
        path: "",
        rule: "icon-size",
        detail:
          '루트 svg는 width="24" height="24" viewBox="0 0 24 24"여야 한다: height="24px", viewBox 없음',
      },
    ]);
  });
});
