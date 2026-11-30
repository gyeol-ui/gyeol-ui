// 검사 규칙 `semantic-role`의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 빌드가 실제로 규칙을 어긴 토큰 폴더에서 실패하는지는 scripts/build-tokens.test.ts가 확인한다.
import { describe, expect, it } from "vitest";
import { checkSemanticRole } from "./check-semantic-role.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkSemanticRole.name, () => {
  it("이름이 Role이거나 Role-로 시작하지 않는 토큰을 알리고, alpha 그룹은 통과시킨다", () => {
    // given, when
    const violations = checkSemanticRole({
      file: "Semantic/light.tokens.json",
      tokens: [
        toToken({ path: "bg-surface", value: "{color.white}" }),
        toToken({ path: "fg-on-accent", value: "{color.white}" }),
        toToken({ path: "border-default", value: "{color.white}" }),
        toToken({ path: "ring-offset", value: "{bg-surface}" }),
        toToken({ path: "alpha.90", value: "{bg-surface}" }),
        toToken({ path: "brand-primary", value: "{color.white}" }),
        toToken({ path: "background", value: "{color.white}" }),
        toToken({ path: "ring", value: "{color.white}" }),
        toToken({ path: "alpha-90", value: "{bg-surface}" }),
      ],
    });

    // then
    const detail =
      "Semantic 이름의 첫 조각은 Role(bg, fg, border, ring-offset)이어야 한다. alpha 그룹만 예외다";
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "brand-primary",
        rule: "semantic-role",
        detail,
      },
      {
        file: "Semantic/light.tokens.json",
        path: "background",
        rule: "semantic-role",
        detail,
      },
      {
        file: "Semantic/light.tokens.json",
        path: "ring",
        rule: "semantic-role",
        detail,
      },
      {
        file: "Semantic/light.tokens.json",
        path: "alpha-90",
        rule: "semantic-role",
        detail,
      },
    ]);
  });
});
