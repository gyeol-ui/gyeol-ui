import { describe, expect, it } from "vitest";
import { checkDurationMs } from "./check-duration-ms.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkDurationMs.name, () => {
  it("0 이상의 ms 값은 통과하고, duration이 아닌 토큰은 건너뛴다", () => {
    // given, when
    const violations = checkDurationMs({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({
          path: "motion.duration.fast",
          value: { value: 100, unit: "ms" },
          type: "duration",
        }),
        toToken({
          path: "motion.duration.none",
          value: { value: 0, unit: "ms" },
          type: "duration",
        }),
        toToken({ path: "spacing.4", value: 16, type: "number" }),
      ],
    });

    // then
    expect(violations).toEqual([]);
  });

  it.each([
    ["ms가 아닌 단위", { value: 0.1, unit: "s" }, '{"value":0.1,"unit":"s"}'],
    ["음수", { value: -100, unit: "ms" }, '{"value":-100,"unit":"ms"}'],
    [
      "숫자가 아닌 값",
      { value: "100", unit: "ms" },
      '{"value":"100","unit":"ms"}',
    ],
    ["객체가 아닌 값", 100, "100"],
  ])("%s를 알린다", (_, value, shown) => {
    // given, when
    const violations = checkDurationMs({
      file: "Primitive/default.tokens.json",
      tokens: [toToken({ path: "motion.duration.x", value, type: "duration" })],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "motion.duration.x",
        rule: "duration-ms",
        detail: `duration은 0 이상의 ms 값({ value, unit: "ms" })이어야 한다. 지금은 ${shown}이다`,
      },
    ]);
  });
});
