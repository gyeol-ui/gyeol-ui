import { describe, expect, it } from "vitest";
import { formatIndexModule } from "./format-index-module.ts";

describe(formatIndexModule.name, () => {
  it("createIcon, IconProps와 Icon마다 named export를 쓴다", () => {
    // given, when
    const source = formatIndexModule({
      icons: [
        { iconName: "check", componentName: "CheckIcon" },
        { iconName: "chevron-down", componentName: "ChevronDownIcon" },
      ],
      createIconPath: "../create-icon.ts",
    });

    // then
    expect(source).toBe(
      [
        "// scripts/build.ts가 svg/의 원본 SVG에서 만든 파일이다. 고치지 않는다",
        'export { createIcon, type IconProps } from "../create-icon.ts";',
        'export { CheckIcon } from "./icons/check.ts";',
        'export { ChevronDownIcon } from "./icons/chevron-down.ts";',
        "",
      ].join("\n"),
    );
  });

  it("Icon이 없으면 createIcon과 IconProps만 내보낸다", () => {
    // given, when
    const source = formatIndexModule({
      icons: [],
      createIconPath: "../create-icon.ts",
    });

    // then
    expect(source).toBe(
      [
        "// scripts/build.ts가 svg/의 원본 SVG에서 만든 파일이다. 고치지 않는다",
        'export { createIcon, type IconProps } from "../create-icon.ts";',
        "",
      ].join("\n"),
    );
  });
});
