import { describe, expect, it } from "vitest";
import { checkSemanticNamesMatch } from "./check-semantic-names-match.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkSemanticNamesMatch.name, () => {
  it("다른 Color Scheme 파일에만 있는 토큰을 빠진 쪽 파일의 위반으로 알린다", () => {
    // given, when
    const violations = checkSemanticNamesMatch({
      light: {
        file: "Semantic/light.tokens.json",
        tokens: [
          toToken({ path: "bg-surface", value: "{color.white}" }),
          toToken({ path: "fg-default", value: "{color.black}" }),
        ],
      },
      dark: {
        file: "Semantic/dark.tokens.json",
        tokens: [toToken({ path: "bg-surface", value: "{color.black}" })],
      },
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/dark.tokens.json",
        path: "fg-default",
        rule: "semantic-names-match",
        detail: "Semantic/light.tokens.json에 있는 Semantic이 이 파일에 없다",
      },
    ]);
  });
});
