import { describe, expect, it } from "vitest";
import { readIconExportFixture } from "../__test__/figma-fixture.ts";
import { checkIconExport } from "./check-icon-export.ts";

describe(checkIconExport.name, () => {
  it("규칙을 지킨 Icon은 컴포넌트 이름에 .svg를 붙인 파일 이름 → SVG 묶음이 된다", () => {
    // given, when
    const result = checkIconExport([
      { name: "check", svg: CHECK_SVG },
      { name: "minus", svg: MINUS_SVG },
    ]);

    // then
    expect(result).toEqual({
      status: "valid",
      files: { "check.svg": CHECK_SVG, "minus.svg": MINUS_SVG },
    });
  });

  it("Figma Icons 페이지에서 뜬 Icon 12개는 규칙을 지킨다", async () => {
    // given
    const icons = await readIconExportFixture();

    // when
    const result = checkIconExport(icons);

    // then
    expect(result.status).toBe("valid");
  });

  it("이름이 같은 컴포넌트가 둘 이상이면 하나로 덮어쓰지 않고 icon-name-unique 위반을 낸다", async () => {
    // given: check 컴포넌트가 둘 있다
    const [check, chevronDown] = await readIconExportFixture();
    if (check === undefined || chevronDown === undefined) throw new Error();

    // when
    const result = checkIconExport([
      check,
      chevronDown,
      { name: "check", svg: chevronDown.svg },
    ]);

    // then
    expect(result).toEqual({
      status: "invalid",
      violations: [
        {
          file: "check.svg",
          path: "",
          rule: "icon-name-unique",
          detail: "Icons 페이지에 이름이 check인 컴포넌트가 2개 있다",
        },
      ],
    });
  });

  it("이름과 SVG 규칙 위반을 Icon마다 모두 돌려준다", async () => {
    // given: Figma 이름에 /가 있고, 다른 하나는 48×48이다
    const [check, chevronDown] = await readIconExportFixture();
    if (check === undefined || chevronDown === undefined) throw new Error();

    // when
    const result = checkIconExport([
      { name: "arrows/check", svg: check.svg },
      {
        name: "chevron-down",
        svg: chevronDown.svg.replace(
          'width="24" height="24" viewBox="0 0 24 24"',
          'width="48" height="48" viewBox="0 0 48 48"',
        ),
      },
    ]);

    // then
    expect(result.status).toBe("invalid");
    if (result.status !== "invalid") return;
    expect(result.violations.map(({ file, rule }) => ({ file, rule }))).toEqual(
      [
        { file: "arrows/check.svg", rule: "icon-name" },
        { file: "chevron-down.svg", rule: "icon-size" },
      ],
    );
  });

  it("Icons 페이지에 컴포넌트가 없으면 내보낼 수 없다", () => {
    // given, when
    const result = checkIconExport([]);

    // then
    expect(result).toEqual({
      status: "failed",
      problems: [
        "Icons 페이지에 컴포넌트가 없다. Icon은 Icons 페이지에 컴포넌트로 둔다.",
      ],
    });
  });
});

const CHECK_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M20 6L9 17L4 12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="black"/>
</svg>
`;

const MINUS_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M5 12H19" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="black"/>
</svg>
`;
