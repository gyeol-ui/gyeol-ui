// 검사 규칙 `color-srgb`의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 빌드가 실제로 규칙을 어긴 토큰 폴더에서 실패하는지는 scripts/build-tokens.test.ts가 확인한다.
import { describe, expect, it } from "vitest";
import { checkColorSrgb } from "./check-color-srgb.ts";
import { toToken } from "../__test__/token-fixture.ts";

const WHITE = { colorSpace: "srgb", components: [1, 1, 1] };

describe(checkColorSrgb.name, () => {
  it("srgb 색 객체가 아닌 색을 알리고, 참조와 색이 아닌 토큰은 건너뛴다", () => {
    // given, when
    const violations = checkColorSrgb({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "color.white", value: WHITE }),
        toToken({ path: "color.green", value: "#00ff00" }),
        toToken({ path: "color.ink", value: "{color.black}" }),
        toToken({ path: "spacing.4", value: 16, type: "number" }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "color.green",
        rule: "color-srgb",
        detail:
          '색은 srgb 색 객체({ "colorSpace": "srgb", "components": [r, g, b] })여야 한다. 지금은 "#00ff00"이다',
      },
    ]);
  });
});
