import { describe, expect, it } from "vitest";
import { findBreakingHint } from "./find-breaking-hint.ts";

describe(findBreakingHint.name, () => {
  it("삭제된 토큰이 있는데 !가 없으면 !를 붙이라고 안내한다", () => {
    // given, when
    const hint = findBreakingHint({
      scope: "tokens",
      removedCount: 2,
      breaking: false,
    });

    // then
    expect(hint).toBe(
      "삭제된 토큰이 2개 있다. 토큰을 지우거나 이름을 바꾸면 쓰는 코드가 깨지므로 !를 붙인다.",
    );
  });

  it("안내 문구는 scope에 맞는 단위 이름(icons → Icon)을 쓴다", () => {
    // given, when
    const hint = findBreakingHint({
      scope: "icons",
      removedCount: 1,
      breaking: false,
    });

    // then
    expect(hint).toBe(
      "삭제된 Icon이 1개 있다. Icon을 지우거나 이름을 바꾸면 쓰는 코드가 깨지므로 !를 붙인다.",
    );
  });

  it("!를 이미 붙였으면 안내하지 않는다", () => {
    // given, when
    const hint = findBreakingHint({
      scope: "tokens",
      removedCount: 2,
      breaking: true,
    });

    // then
    expect(hint).toBeUndefined();
  });

  it("삭제된 토큰이 없으면 안내하지 않는다", () => {
    // given, when
    const hint = findBreakingHint({
      scope: "tokens",
      removedCount: 0,
      breaking: false,
    });

    // then
    expect(hint).toBeUndefined();
  });
});
