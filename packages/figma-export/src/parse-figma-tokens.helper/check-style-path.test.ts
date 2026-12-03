import { describe, expect, it } from "vitest";
import { checkStylePath } from "./check-style-path.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkStylePath.name, () => {
  it("typography.<그룹>.<크기>가 아닌 typography와 shadow.<이름>이 아닌 shadow를 알리고, Style 타입이 아닌 토큰은 건너뛴다", () => {
    // given, when
    const violations = checkStylePath({
      file: "Style/default.tokens.json",
      tokens: [
        toToken({ path: "typography.body.md", type: "typography", value: {} }),
        toToken({ path: "typography.body", type: "typography", value: {} }),
        toToken({ path: "font.body.md", type: "typography", value: {} }),
        toToken({ path: "border", type: "border", value: {} }),
        toToken({ path: "shadow.raised", type: "shadow", value: {} }),
        toToken({ path: "shadow.overlay.md", type: "shadow", value: {} }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Style/default.tokens.json",
        path: "typography.body",
        rule: "style-path",
        detail: "typography Style의 경로는 typography.<그룹>.<크기>여야 한다",
      },
      {
        file: "Style/default.tokens.json",
        path: "font.body.md",
        rule: "style-path",
        detail: "typography Style의 경로는 typography.<그룹>.<크기>여야 한다",
      },
      {
        file: "Style/default.tokens.json",
        path: "shadow.overlay.md",
        rule: "style-path",
        detail: "shadow Style의 경로는 shadow.<이름>여야 한다",
      },
    ]);
  });
});
