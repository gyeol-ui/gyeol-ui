import { describe, expect, it } from "vitest";
import { findBreakingHint, formatPrTitle } from "./SyncPanel.helper.ts";

describe(formatPrTitle.name, () => {
  it("타입과 설명으로 (tokens) scope의 PR 제목을 쓴다", () => {
    // given, when
    const title = formatPrTitle({
      type: "feat",
      breaking: false,
      description: "Figma 토큰을 동기화한다",
    });

    // then
    expect(title).toBe("feat(tokens): Figma 토큰을 동기화한다");
  });

  it("breaking이면 scope 뒤에 !를 붙인다", () => {
    // given, when
    const title = formatPrTitle({
      type: "fix",
      breaking: true,
      description: "border 토큰 이름을 바꾼다",
    });

    // then
    expect(title).toBe("fix(tokens)!: border 토큰 이름을 바꾼다");
  });

  it("설명 앞뒤의 공백을 지운다", () => {
    // given, when
    const title = formatPrTitle({
      type: "feat",
      breaking: false,
      description: "  색을 고친다 ",
    });

    // then
    expect(title).toBe("feat(tokens): 색을 고친다");
  });
});

describe(findBreakingHint.name, () => {
  it("삭제된 토큰이 있는데 !가 없으면 !를 붙이라고 안내한다", () => {
    // given, when
    const hint = findBreakingHint({ removedCount: 2, breaking: false });

    // then
    expect(hint).toBe(
      "삭제된 토큰이 2개 있다. 토큰을 지우거나 이름을 바꾸면 쓰는 코드가 깨지므로 !를 붙인다.",
    );
  });

  it("!를 이미 붙였으면 안내하지 않는다", () => {
    // given, when
    const hint = findBreakingHint({ removedCount: 2, breaking: true });

    // then
    expect(hint).toBeUndefined();
  });

  it("삭제된 토큰이 없으면 안내하지 않는다", () => {
    // given, when
    const hint = findBreakingHint({ removedCount: 0, breaking: false });

    // then
    expect(hint).toBeUndefined();
  });
});
