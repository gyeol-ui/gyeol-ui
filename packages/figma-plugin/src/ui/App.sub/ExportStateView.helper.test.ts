import { describe, expect, it } from "vitest";
import { toHex } from "./ExportStateView.helper.ts";

describe(toHex.name, () => {
  it("sRGB components(0–1)를 반올림해 대문자 #RRGGBB로 쓴다", () => {
    // given, when
    const hex = toHex([1, 0.5, 0.0627]);

    // then
    expect(hex).toBe("#FF8010");
  });
});

/** 파일 묶음에서 파일 하나의 JSON을 고친 새 묶음을 돌려준다 */
