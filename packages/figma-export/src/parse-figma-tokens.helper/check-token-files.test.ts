import { describe, expect, it } from "vitest";
import { checkTokenFiles } from "./check-token-files.ts";

describe(checkTokenFiles.name, () => {
  it("빠진 파일을 먼저, 더 있는 파일을 그 뒤에 알린다", () => {
    // given, when
    const violations = checkTokenFiles({
      files: ["Primitive/default.tokens.json", "Semantic/hc.tokens.json"],
      expected: ["Primitive/default.tokens.json", "Semantic/light.tokens.json"],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        rule: "token-files",
        detail: "파일이 없다",
      },
      {
        file: "Semantic/hc.tokens.json",
        rule: "token-files",
        detail:
          "토큰 폴더에는 Primitive/default.tokens.json, Semantic/light.tokens.json만 둔다",
      },
    ]);
  });

  it("optional 파일은 없어도 되고 있어도 된다", () => {
    // given, when
    const violations = checkTokenFiles({
      files: ["Primitive/default.tokens.json", "Style/default.tokens.json"],
      expected: ["Primitive/default.tokens.json"],
      optional: ["Style/default.tokens.json", "Style/other.tokens.json"],
    });

    // then
    expect(violations).toEqual([]);
  });
});
