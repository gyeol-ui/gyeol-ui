import { describe, expect, it } from "vitest";
import { checkSemanticRole } from "./check-semantic-role.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkSemanticRole.name, () => {
  it("이름이 Role-로 시작하지 않는 토큰을 알리고, alpha 그룹은 통과시킨다", () => {
    // given, when
    const violations = checkSemanticRole({
      file: "Semantic/light.tokens.json",
      tokens: [
        toToken({ path: "bg-surface", value: "{color.white}" }),
        toToken({ path: "fg-on-accent", value: "{color.white}" }),
        toToken({ path: "border-default", value: "{color.white}" }),
        toToken({ path: "outline-focus", value: "{color.white}" }),
        toToken({ path: "shadow-default", value: "{color.black}" }),
        toToken({ path: "ring-offset", value: "{bg-surface}" }),
        toToken({ path: "alpha.90", value: "{bg-surface}" }),
        toToken({ path: "brand-primary", value: "{color.white}" }),
        toToken({ path: "background", value: "{color.white}" }),
        toToken({ path: "ring", value: "{color.white}" }),
        toToken({ path: "alpha-90", value: "{bg-surface}" }),
        toToken({ path: "outline", value: "{color.white}" }),
      ],
    });

    // then
    const detail =
      "Semantic 이름은 Role(bg, fg, border, outline, shadow) 뒤에 -와 이름을 붙인 것이어야 한다. alpha 그룹만 예외다";
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "ring-offset",
        rule: "semantic-role",
        detail,
      },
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
      {
        file: "Semantic/light.tokens.json",
        path: "outline",
        rule: "semantic-role",
        detail,
      },
    ]);
  });
});
