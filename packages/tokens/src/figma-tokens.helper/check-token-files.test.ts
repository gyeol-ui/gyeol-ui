// 검사 규칙 `token-files`의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 빌드가 실제로 규칙을 어긴 토큰 폴더에서 실패하는지는 scripts/build-tokens.test.ts가 확인한다.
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
        path: "",
        rule: "token-files",
        detail: "파일이 없다",
      },
      {
        file: "Semantic/hc.tokens.json",
        path: "",
        rule: "token-files",
        detail:
          "토큰 폴더에는 Primitive/default.tokens.json, Semantic/light.tokens.json만 둔다",
      },
    ]);
  });
});
