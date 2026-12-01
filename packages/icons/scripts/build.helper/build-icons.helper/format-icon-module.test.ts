import { describe, expect, it } from "vitest";
import { formatIconModule } from "./format-icon-module.ts";

describe(formatIconModule.name, () => {
  it("모양 데이터를 createIcon에 넘기는 모듈을 쓴다", () => {
    // given, when
    const source = formatIconModule({
      componentName: "ChevronDownIcon",
      data: {
        attributes: { fill: "none", viewBox: "0 0 24 24" },
        children: [["path", { d: "m6 9 6 6 6-6", stroke: "currentColor" }]],
      },
      createIconPath: "../../create-icon.ts",
    });

    // then
    expect(source).toBe(
      [
        "// scripts/build.ts가 svg/의 원본 SVG에서 만든 파일이다. 고치지 않는다",
        'import { createIcon, type IconComponent } from "../../create-icon.ts";',
        "",
        "export const ChevronDownIcon: IconComponent = /* @__PURE__ */ createIcon({",
        '  name: "ChevronDownIcon",',
        '  attributes: {"fill":"none","viewBox":"0 0 24 24"},',
        '  children: [["path",{"d":"m6 9 6 6 6-6","stroke":"currentColor"}]],',
        "});",
        "",
      ].join("\n"),
    );
  });
});
