import { describe, expect, it } from "vitest";
import { setAtPath } from "./set-at-path.ts";

describe(setAtPath.name, () => {
  it("없는 중간 그룹을 만들고 있는 그룹은 그대로 둔 채 경로에 값을 둔다", () => {
    // given
    const group = { color: { white: 1 } };

    // when
    setAtPath({ group, path: ["color", "gray", "900"], value: 2 });

    // then
    expect(group).toEqual({ color: { white: 1, gray: { "900": 2 } } });
  });
});
