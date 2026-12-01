import { describe, expect, it } from "vitest";
import { toIconSvg } from "./icon-svg-fixture.ts";

describe(toIconSvg.name, () => {
  it("SVG 문자열을 icon.svg 파일의 루트 svg 요소로 읽는다", () => {
    // given, when
    const icon = toIconSvg('<svg width="24"><path d="M0 0"/></svg>');

    // then
    expect(icon).toEqual({
      file: "icon.svg",
      root: {
        type: "element",
        name: "svg",
        attributes: { width: "24" },
        children: [
          {
            type: "element",
            name: "path",
            attributes: { d: "M0 0" },
            children: [],
          },
        ],
      },
    });
  });

  it("읽지 못하면 던진다", () => {
    // given, when, then
    expect(() => toIconSvg("<svg>")).toThrow();
  });
});
