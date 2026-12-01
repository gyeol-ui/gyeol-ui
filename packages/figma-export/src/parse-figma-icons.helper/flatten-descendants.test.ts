import { describe, expect, it } from "vitest";
import { flattenDescendants } from "./flatten-descendants.ts";
import { toIconSvg } from "./__test__/icon-svg-fixture.ts";

describe(flattenDescendants.name, () => {
  it("요소 아래의 요소를 문서 순서로 펼치고 요소 자신은 넣지 않는다", () => {
    // given
    const { root } = toIconSvg("<svg><g><path/></g><circle/></svg>");

    // when
    const names = flattenDescendants(root).map(({ name }) => name);

    // then
    expect(names).toEqual(["g", "path", "circle"]);
  });
});
