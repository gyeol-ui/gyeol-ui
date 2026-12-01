import { describe, expect, it } from "vitest";
import {
  IconValidationError,
  parseFigmaIcons,
  safeParseFigmaIcons,
} from "./index.ts";
import { readIconExportFixture } from "../__test__/icon-export-fixture.ts";

describe(safeParseFigmaIcons.name, () => {
  it("Figma Icons 페이지에서 뜬 SVG 12개는 검증을 통과하고 Icon 이름 순으로 돌려준다", async () => {
    // given
    const files = await readIconExportFixture();

    // when
    const result = safeParseFigmaIcons(files);

    // then
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.icons.map(({ name }) => name)).toEqual([
      "check",
      "chevron-down",
      "chevron-left",
      "chevron-right",
      "chevron-up",
      "circle-alert",
      "circle-check",
      "info",
      "minus",
      "plus",
      "search",
      "x",
    ]);
    expect(result.icons[0]?.svg).toBe(files["check.svg"]);
  });

  it("파일 이름이 kebab-case.svg가 아니면 icon-name 위반을 돌려준다", () => {
    // given, when
    const result = safeParseFigmaIcons({
      "ChevronDown.svg": CHECK_SVG,
      "chevron_up.svg": CHECK_SVG,
      "icons/check.svg": CHECK_SVG,
      "check.png": CHECK_SVG,
      "2fa.svg": CHECK_SVG,
    });

    // then
    expect(result).toEqual({
      ok: false,
      violations: [
        "2fa.svg",
        "ChevronDown.svg",
        "check.png",
        "chevron_up.svg",
        "icons/check.svg",
      ].map((file) => ({
        file,
        path: "",
        rule: "icon-name",
        detail:
          "파일 이름은 폴더 없이 영문 소문자로 시작하는 kebab-case(소문자, 숫자, -)에 .svg를 붙인 것이어야 한다",
      })),
    });
  });

  it("React 컴포넌트 이름이 같아지는 파일이 둘 이상이면 icon-name-unique 위반을 돌려준다", () => {
    // given, when: 둘 다 Arrow2Icon이 된다
    const result = safeParseFigmaIcons({
      "arrow-2.svg": CHECK_SVG,
      "arrow2.svg": CHECK_SVG,
      "check.svg": CHECK_SVG,
    });

    // then
    expect(result).toEqual({
      ok: false,
      violations: ["arrow-2.svg", "arrow2.svg"].map((file) => ({
        file,
        path: "",
        rule: "icon-name-unique",
        detail:
          "React 컴포넌트 이름 Arrow2Icon이 arrow-2.svg, arrow2.svg에서 겹친다",
      })),
    });
  });

  it("루트의 width, height, viewBox가 24×24가 아니면 icon-size 위반을 돌려준다", () => {
    // given, when
    const result = safeParseFigmaIcons({
      "small.svg": CHECK_SVG.replace(
        'width="24" height="24" viewBox="0 0 24 24"',
        'width="16" height="16" viewBox="0 0 16 16"',
      ),
      "no-view-box.svg": CHECK_SVG.replace(' viewBox="0 0 24 24"', ""),
    });

    // then
    expect(result).toEqual({
      ok: false,
      violations: [
        {
          file: "no-view-box.svg",
          path: "",
          rule: "icon-size",
          detail:
            '루트 svg는 width="24" height="24" viewBox="0 0 24 24"여야 한다: viewBox 없음',
        },
        {
          file: "small.svg",
          path: "",
          rule: "icon-size",
          detail:
            '루트 svg는 width="24" height="24" viewBox="0 0 24 24"여야 한다: width="16", height="16", viewBox="0 0 16 16"',
        },
      ],
    });
  });

  it("허용하지 않는 요소가 있으면 요소 이름을 담은 icon-element 위반을 돌려준다", () => {
    // given, when
    const result = safeParseFigmaIcons({
      "gradient.svg": CHECK_SVG.replace(
        "</svg>",
        '<defs><linearGradient id="a"><stop offset="0"/></linearGradient></defs>\n</svg>',
      ),
      "grouped.svg": CHECK_SVG.replace(
        "<path",
        '<g><circle r="1"/><path',
      ).replace("</svg>", "</g></svg>"),
      "text.svg": CHECK_SVG.replace("</svg>", "<text>A</text>\n</svg>"),
    });

    // then
    expect(result).toEqual({
      ok: false,
      violations: [
        {
          file: "gradient.svg",
          path: "",
          rule: "icon-element",
          detail:
            "허용하는 요소는 path, circle, rect, line, polyline, polygon, g뿐이다: defs, linearGradient, stop",
        },
        {
          file: "text.svg",
          path: "",
          rule: "icon-element",
          detail:
            "허용하는 요소는 path, circle, rect, line, polyline, polygon, g뿐이다: text",
        },
      ],
    });
  });

  it("XML로 읽을 수 없거나 최상위 요소가 svg가 아니면 icon-svg 위반을 돌려준다", () => {
    // given, when
    const result = safeParseFigmaIcons({
      "broken.svg": "<svg><path></svg>",
      "not-svg.svg": "<html></html>",
    });

    // then
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(
      result.violations.map(({ file, rule, detail }) => ({
        file,
        rule,
        detail: detail.split(":")[0],
      })),
    ).toEqual([
      { file: "broken.svg", rule: "icon-svg", detail: "SVG를 읽지 못했다" },
      {
        file: "not-svg.svg",
        rule: "icon-svg",
        detail: "최상위 요소는 svg 하나여야 한다",
      },
    ]);
  });

  it("fill과 stroke에 쓰인 색이 둘 이상이면 icon-color 위반을 돌려준다. none은 색으로 세지 않는다", () => {
    // given, when
    const result = safeParseFigmaIcons({
      "two-colors.svg": CHECK_SVG.replace(
        "</svg>",
        '<circle cx="12" cy="12" r="2" fill="#FF0000" stroke="none"/>\n</svg>',
      ),
      "same-color.svg": CHECK_SVG.replace(
        "</svg>",
        '<circle cx="12" cy="12" r="2" fill="BLACK"/>\n</svg>',
      ),
    });

    // then
    expect(result).toEqual({
      ok: false,
      violations: [
        {
          file: "two-colors.svg",
          path: "",
          rule: "icon-color",
          detail: "fill과 stroke에 쓰는 색은 하나여야 한다: black, #ff0000",
        },
      ],
    });
  });

  it(".으로 시작하는 파일은 Icon으로 보지 않고 검사하지 않는다", () => {
    // given, when
    const result = safeParseFigmaIcons({
      ".DS_Store": "",
      "check.svg": CHECK_SVG,
    });

    // then
    expect(result).toEqual({
      ok: true,
      icons: [{ name: "check", svg: CHECK_SVG }],
    });
  });
});

describe(parseFigmaIcons.name, () => {
  it("통과하면 safeParseFigmaIcons와 같은 Icon을 돌려준다", async () => {
    // given
    const files = await readIconExportFixture();

    // when
    const icons = parseFigmaIcons(files);

    // then
    expect(safeParseFigmaIcons(files)).toEqual({ ok: true, icons });
  });

  it("위반이 있으면 safeParseFigmaIcons와 같은 위반을 담은 IconValidationError를 던진다", () => {
    // given
    const files = {
      "Check.svg": CHECK_SVG,
      "text.svg": CHECK_SVG.replace("</svg>", "<text>A</text></svg>"),
    };

    // when
    let thrown: unknown;
    try {
      parseFigmaIcons(files);
    } catch (error) {
      thrown = error;
    }

    // then
    expect(thrown).toBeInstanceOf(IconValidationError);
    if (!(thrown instanceof IconValidationError)) return;
    expect(thrown.message).toContain("아이콘 SVG가 규칙을 2곳에서 어겼다.");
    expect(safeParseFigmaIcons(files)).toEqual({
      ok: false,
      violations: thrown.violations,
    });
  });
});

const CHECK_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M20 6L9 17L4 12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="black"/>
</svg>
`;
