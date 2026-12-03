import { describe, expect, it } from "vitest";
import { checkPrimitiveType } from "./check-primitive-type.ts";
import { toToken } from "../__test__/token-fixture.ts";

const WHITE = { colorSpace: "srgb", components: [1, 1, 1] };

describe(checkPrimitiveType.name, () => {
  it("color, number, font 범주의 string, motion 범주의 duration, easing은 통과한다", () => {
    // given, when
    const violations = checkPrimitiveType({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "color.white", value: WHITE }),
        toToken({ path: "spacing.4", value: 16, type: "number" }),
        toToken({
          path: "font.family.sans",
          value: "Pretendard",
          type: "string",
        }),
        toToken({
          path: "motion.duration.fast",
          value: { value: 100, unit: "ms" },
          type: "duration",
        }),
        toToken({
          path: "motion.easing.standard",
          value: "cubic-bezier(0.2, 0, 0, 1)",
          type: "easing",
        }),
      ],
    });

    // then
    expect(violations).toEqual([]);
  });

  it("motion.duration 밖의 duration, motion.easing 밖의 easing, font 밖의 string을 알린다", () => {
    // given, when
    const violations = checkPrimitiveType({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({
          path: "spacing.fast",
          value: { value: 100, unit: "ms" },
          type: "duration",
        }),
        toToken({ path: "radius.ease", value: "linear", type: "easing" }),
        // 하위 그룹이 엇갈리면 Tailwind namespace도 엇갈린다(--ease-fast에 100ms)
        toToken({
          path: "motion.easing.fast",
          value: { value: 100, unit: "ms" },
          type: "duration",
        }),
        toToken({ path: "radius.label", value: "md", type: "string" }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "spacing.fast",
        rule: "primitive-type",
        detail: "duration은 경로가 motion.duration.*일 때만 쓸 수 있다",
      },
      {
        file: "Primitive/default.tokens.json",
        path: "radius.ease",
        rule: "primitive-type",
        detail: "easing은 경로가 motion.easing.*일 때만 쓸 수 있다",
      },
      {
        file: "Primitive/default.tokens.json",
        path: "motion.easing.fast",
        rule: "primitive-type",
        detail: "duration은 경로가 motion.duration.*일 때만 쓸 수 있다",
      },
      {
        file: "Primitive/default.tokens.json",
        path: "radius.label",
        rule: "primitive-type",
        detail: "string은 경로가 font.*일 때만 쓸 수 있다",
      },
    ]);
  });

  it("허용하지 않는 $type을 알린다", () => {
    // given, when
    const violations = checkPrimitiveType({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "flag.on", value: true, type: "boolean" }),
        toToken({
          path: "spacing.4",
          value: { value: 16, unit: "px" },
          type: "dimension",
        }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "flag.on",
        rule: "primitive-type",
        detail:
          'Primitive의 $type은 color, number, string, duration, easing 중 하나여야 한다. 지금은 "boolean"이다',
      },
      {
        file: "Primitive/default.tokens.json",
        path: "spacing.4",
        rule: "primitive-type",
        detail:
          'Primitive의 $type은 color, number, string, duration, easing 중 하나여야 한다. 지금은 "dimension"이다',
      },
    ]);
  });
});
