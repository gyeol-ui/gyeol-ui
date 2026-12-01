import { describe, expect, it } from "vitest";
import { parseIconSvg } from "./parse-icon-svg.ts";

describe(parseIconSvg.name, () => {
  it("최상위 svg 요소를 속성과 자식 요소 그대로 돌려준다", () => {
    // given, when
    const parsed = parseIconSvg({
      file: "minus.svg",
      svg: '<?xml version="1.0"?>\n<svg viewBox="0 0 24 24"><path d="M5 12H19"/></svg>\n',
    });

    // then
    expect(parsed).toEqual({
      ok: true,
      icon: {
        file: "minus.svg",
        root: {
          type: "element",
          name: "svg",
          attributes: { viewBox: "0 0 24 24" },
          children: [
            {
              type: "element",
              name: "path",
              attributes: { d: "M5 12H19" },
              children: [],
            },
          ],
        },
      },
    });
  });

  it("XML로 읽지 못하면 SVGO의 오류 메시지를 담은 icon-svg 위반을 돌려준다", () => {
    // given, when
    const parsed = parseIconSvg({
      file: "broken.svg",
      svg: "<svg><path></svg>",
    });

    // then
    expect(parsed).toEqual({
      ok: false,
      violation: {
        file: "broken.svg",
        path: "",
        rule: "icon-svg",
        detail: expect.stringMatching(/^SVG를 읽지 못했다: .+/),
      },
    });
  });

  it("최상위 요소가 svg가 아니면 icon-svg 위반을 돌려준다", () => {
    // given, when
    const parsed = parseIconSvg({ file: "page.svg", svg: "<html></html>" });

    // then
    expect(parsed).toEqual({
      ok: false,
      violation: {
        file: "page.svg",
        path: "",
        rule: "icon-svg",
        detail: "최상위 요소는 svg 하나여야 한다",
      },
    });
  });
});
