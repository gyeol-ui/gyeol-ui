import { describe, expect, it } from "vitest";
import { formatPrTitle } from "./format-pr-title.ts";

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
