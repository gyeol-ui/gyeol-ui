// 검사 규칙 `reference-no-cycle`의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 빌드가 실제로 규칙을 어긴 토큰 폴더에서 실패하는지는 scripts/build-tokens.test.ts가 확인한다.
import { describe, expect, it } from "vitest";
import { checkReferenceNoCycle } from "./check-reference-no-cycle.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkReferenceNoCycle.name, () => {
  it("순환을 순환에 든 토큰 중 파일에서 가장 앞의 토큰에서 알린다", () => {
    // given, when: c → b → a → b. 순환은 a → b → a이고 a가 b보다 앞에 있다
    const violations = checkReferenceNoCycle({
      file: "Semantic/light.tokens.json",
      tokens: [
        toToken({ path: "a", value: "{b}" }),
        toToken({ path: "b", value: "{a}" }),
        toToken({ path: "c", value: "{b}" }),
        toToken({ path: "d", value: "{color.white}" }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "a",
        rule: "reference-no-cycle",
        detail: "참조가 순환한다: a → b → a",
      },
    ]);
  });
});
