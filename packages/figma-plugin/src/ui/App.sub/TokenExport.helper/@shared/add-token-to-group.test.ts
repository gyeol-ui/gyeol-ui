import { describe, expect, it } from "vitest";
import { addTokenToGroup } from "./add-token-to-group.ts";

describe(addTokenToGroup.name, () => {
  it("없는 중간 그룹을 만들고 이미 있는 그룹 안에 토큰을 더한다", () => {
    // given
    const group = { color: { white: { $value: "#FFF" } } };

    // when
    addTokenToGroup({
      group,
      path: ["color", "gray", "900"],
      token: { $value: "#111" },
    });

    // then
    expect(group).toEqual({
      color: { white: { $value: "#FFF" }, gray: { "900": { $value: "#111" } } },
    });
  });
});
