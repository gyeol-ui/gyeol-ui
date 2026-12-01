import { describe, expect, it } from "vitest";
import { toComparableSvg } from "./diff-figma-icons.helper.ts";

describe(toComparableSvg.name, () => {
  it("숫자를 줄이고 속성을 정렬한다. 색은 그대로 둔다", () => {
    // given, when
    const svg = toComparableSvg(
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">\n<path d="M20.0000001 6L9 17L4 12" stroke-width="2" stroke="black"/>\n</svg>\n',
    );

    // then
    expect(svg).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="#000" stroke-width="2" d="M20 6 9 17l-5-5"/></svg>',
    );
  });
});
