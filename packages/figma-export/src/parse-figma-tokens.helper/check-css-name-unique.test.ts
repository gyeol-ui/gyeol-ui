import { describe, expect, it } from "vitest";
import { checkCssNameUnique, indexCssNames } from "./check-css-name-unique.ts";
import { toToken } from "../__test__/token-fixture.ts";

const WHITE = { colorSpace: "srgb", components: [1, 1, 1] };

describe(indexCssNames.name, () => {
  it("CSS 변수 이름(접두사 제외)을 그 토큰의 위치로 잇는다", () => {
    // given, when
    const names = indexCssNames({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "color.white", value: WHITE }),
        toToken({ path: "color.gray.900", value: WHITE }),
      ],
    });

    // then
    expect(names).toEqual(
      new Map([
        ["color-white", "Primitive/default.tokens.json color.white"],
        ["color-gray-900", "Primitive/default.tokens.json color.gray.900"],
      ]),
    );
  });
});

describe(checkCssNameUnique.name, () => {
  it("taken이나 같은 파일의 앞 토큰과 CSS 변수 이름이 겹치면 뒤의 토큰을 알린다", () => {
    // given, when
    const violations = checkCssNameUnique({
      tokenFile: {
        file: "Semantic/light.tokens.json",
        tokens: [
          toToken({ path: "alpha.90", value: "{color.white}" }),
          toToken({ path: "alpha-90", value: "{color.white}" }),
          toToken({ path: "color-white", value: "{color.white}" }),
        ],
      },
      taken: new Map([
        ["color-white", "Primitive/default.tokens.json color.white"],
      ]),
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "alpha-90",
        rule: "css-name-unique",
        detail:
          "CSS 변수 이름 --gyeol-alpha-90이 Semantic/light.tokens.json alpha.90와 겹친다",
      },
      {
        file: "Semantic/light.tokens.json",
        path: "color-white",
        rule: "css-name-unique",
        detail:
          "CSS 변수 이름 --gyeol-color-white이 Primitive/default.tokens.json color.white와 겹친다",
      },
    ]);
  });
});
