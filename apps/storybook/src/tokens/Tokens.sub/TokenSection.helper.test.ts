import { describe, expect, it } from "vitest";
import { findFocusRingVariables } from "./TokenSection.helper.ts";

const FOCUS_RING_TOKENS = [
  { path: "outline-focus", cssVariable: "--gyeol-outline-focus" },
  { path: "outline.width.focus", cssVariable: "--gyeol-outline-width-focus" },
  { path: "outline.offset.focus", cssVariable: "--gyeol-outline-offset-focus" },
  { path: "outline-danger", cssVariable: "--gyeol-outline-danger" },
  {
    path: "outline.width.danger",
    cssVariable: "--gyeol-outline-width-danger",
  },
];

describe(findFocusRingVariables.name, () => {
  it.each(["outline-focus", "outline.width.focus", "outline.offset.focus"])(
    "%s를 넣어도 이름이 같은 width, offset, 색 세 토큰을 모두 찾는다",
    (path) => {
      // given, when, then
      expect(
        findFocusRingVariables({ tokens: FOCUS_RING_TOKENS, path }),
      ).toEqual({
        width: "--gyeol-outline-width-focus",
        offset: "--gyeol-outline-offset-focus",
        color: "--gyeol-outline-focus",
      });
    },
  );

  it("이름이 같은 토큰이 없는 칸은 비운다", () => {
    // given, when, then
    expect(
      findFocusRingVariables({
        tokens: FOCUS_RING_TOKENS,
        path: "outline-danger",
      }),
    ).toEqual({
      width: "--gyeol-outline-width-danger",
      color: "--gyeol-outline-danger",
    });
  });
});
