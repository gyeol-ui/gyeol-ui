// 검사 규칙 `kebab-case`의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 빌드가 실제로 규칙을 어긴 토큰 폴더에서 실패하는지는 scripts/build-tokens.test.ts가 확인한다.
import { describe, expect, it } from "vitest";
import { checkKebabCase } from "./check-kebab-case.ts";
import { toToken } from "../__test__/token-fixture.ts";

const WHITE = { colorSpace: "srgb", components: [1, 1, 1] };

describe(checkKebabCase.name, () => {
  it("kebab-case가 아닌 이름 칸을 모두 적어 알린다", () => {
    // given, when
    const violations = checkKebabCase({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "color.gray.900", value: WHITE }),
        toToken({ path: "Color.dark_gray", value: WHITE }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "Color.dark_gray",
        rule: "kebab-case",
        detail:
          "경로의 이름 칸은 kebab-case(소문자, 숫자, -)여야 한다: Color, dark_gray",
      },
    ]);
  });
});
