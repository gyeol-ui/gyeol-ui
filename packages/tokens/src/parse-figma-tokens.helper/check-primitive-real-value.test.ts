// 검사 규칙 `primitive-real-value`의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 빌드가 실제로 규칙을 어긴 토큰 폴더에서 실패하는지는 scripts/build-tokens.test.ts가 확인한다.
import { describe, expect, it } from "vitest";
import { checkPrimitiveRealValue } from "./check-primitive-real-value.ts";
import {
  toComposedColor,
  toCrossAlias,
  toToken,
} from "../__test__/token-fixture.ts";

const WHITE = { colorSpace: "srgb", components: [1, 1, 1] };

describe(checkPrimitiveRealValue.name, () => {
  it("같은 collection 안의 alias, collection을 넘는 alias, Composed Color를 알리고, 색 값 자체의 alpha는 통과시킨다", () => {
    // given, when
    const violations = checkPrimitiveRealValue({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "color.ink", value: "{color.black}" }),
        toToken({
          path: "color.paper",
          value: WHITE,
          extensions: toCrossAlias("bg-surface").$extensions,
        }),
        toToken({
          path: "color.shade",
          value: { ...WHITE, alpha: 0.5 },
          extensions: toComposedColor({
            targetVariableName: "color/white",
            opacity: 50,
          }).$extensions,
        }),
        toToken({ path: "color.overlay", value: { ...WHITE, alpha: 0.5 } }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "color.ink",
        rule: "primitive-real-value",
        detail: "Primitive는 실제 값만 둔다. alias(color.black)를 쓸 수 없다",
      },
      {
        file: "Primitive/default.tokens.json",
        path: "color.paper",
        rule: "primitive-real-value",
        detail: "Primitive는 실제 값만 둔다. alias(bg-surface)를 쓸 수 없다",
      },
      {
        file: "Primitive/default.tokens.json",
        path: "color.shade",
        rule: "primitive-real-value",
        detail: "Primitive는 실제 값만 둔다. Composed Color를 쓸 수 없다",
      },
    ]);
  });
});
