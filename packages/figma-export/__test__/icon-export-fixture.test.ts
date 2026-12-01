import { describe, expect, it } from "vitest";
import { readIconExportFixture } from "./icon-export-fixture.ts";

describe(readIconExportFixture.name, () => {
  it("Figma Icons 페이지에서 뜬 SVG 12개를 파일 이름으로 묶어 텍스트로 읽는다", async () => {
    // given, when
    const files = await readIconExportFixture();

    // then
    expect(Object.keys(files)).toEqual([
      "check.svg",
      "chevron-down.svg",
      "chevron-left.svg",
      "chevron-right.svg",
      "chevron-up.svg",
      "circle-alert.svg",
      "circle-check.svg",
      "info.svg",
      "minus.svg",
      "plus.svg",
      "search.svg",
      "x.svg",
    ]);
    expect(files["check.svg"]).toMatch(/^<svg width="24" height="24"/);
  });
});
