import { describe, expect, it } from "vitest";
import { toIconData } from "./to-icon-data.ts";

describe(toIconData.name, () => {
  it("SVGO로 정리하고 stroke 색을 currentColor로, 속성 이름을 React 이름으로 바꾼다", () => {
    // given, when
    const data = toIconData(
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">\n' +
        '<path d="M6 9L12 15L18 9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="black"/>\n' +
        "</svg>",
    );

    // then
    expect(data).toEqual({
      attributes: { fill: "none", viewBox: "0 0 24 24" },
      children: [
        [
          "path",
          {
            stroke: "currentColor",
            strokeLinecap: "round",
            strokeLinejoin: "round",
            strokeWidth: "2",
            d: "m6 9 6 6 6-6",
          },
        ],
      ],
    });
  });

  it("fill 색도 currentColor로 바꾸고, 남은 g의 자식은 세 번째 칸에 둔다", () => {
    // given, when
    const data = toIconData(
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<g opacity="0.5"><path fill-rule="evenodd" d="M0 0h24v24z" fill="#FF0000"/><circle cx="2" cy="2" r="2" fill="#FF0000"/></g>' +
        "</svg>",
    );

    // then
    expect(data).toEqual({
      attributes: { fill: "none", viewBox: "0 0 24 24" },
      children: [
        [
          "g",
          { fill: "currentColor", opacity: ".5" },
          [
            ["path", { fillRule: "evenodd", d: "M0 0h24v24z" }],
            ["circle", { cx: "2", cy: "2", r: "2" }],
          ],
        ],
      ],
    });
  });
});
