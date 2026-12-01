// @vitest-environment jsdom
import { IconValidationError } from "@gyeol-ui/figma-export";
import { cleanup, render, screen } from "@testing-library/react";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement, createRef } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildIcons } from "./build-icons.ts";
import { writeSvgDir } from "./__test__/write-svg-dir.ts";
import {
  importBuiltIcon,
  importBuiltIcons,
} from "./__test__/import-built-icons.ts";

afterEach(cleanup);

describe(buildIcons.name, () => {
  it("SVG 파일 하나마다 이름에 Icon을 붙인 컴포넌트를 만든다", async () => {
    // given, when
    const icons = await importBuiltIcons(FIXTURE_DIR);

    // then
    expect(
      Object.keys(icons)
        .filter((name) => name !== "createIcon")
        .toSorted(),
    ).toEqual(["ChevronDownIcon", "CircleAlertIcon", "InfoIcon"]);
  });

  it("정리한 SVG를 색만 currentColor로 바꿔 그린다", async () => {
    // given
    const ChevronDownIcon = await importBuiltIcon({
      svgDir: FIXTURE_DIR,
      name: "ChevronDownIcon",
    });

    // when
    const { container } = render(createElement(ChevronDownIcon));

    // then
    expect(container.innerHTML).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">' +
        '<path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m6 9 6 6 6-6"></path>' +
        "</svg>",
    );
  });

  it("size를 width와 height로 쓴다", async () => {
    // given
    const ChevronDownIcon = await importBuiltIcon({
      svgDir: FIXTURE_DIR,
      name: "ChevronDownIcon",
    });

    // when
    const { container } = render(createElement(ChevronDownIcon, { size: 16 }));

    // then
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("width")).toBe("16");
    expect(svg?.getAttribute("height")).toBe("16");
  });

  it("label이 있으면 role=img와 aria-label을 붙이고 숨기지 않는다", async () => {
    // given
    const CircleAlertIcon = await importBuiltIcon({
      svgDir: FIXTURE_DIR,
      name: "CircleAlertIcon",
    });

    // when
    render(createElement(CircleAlertIcon, { label: "경고" }));

    // then
    const svg = screen.getByRole("img", { name: "경고" });
    expect(svg.hasAttribute("aria-hidden")).toBe(false);
    expect(svg.hasAttribute("focusable")).toBe(false);
  });

  it("className, 나머지 SVG 속성, ref를 루트 svg에 넘긴다", async () => {
    // given
    const InfoIcon = await importBuiltIcon({
      svgDir: FIXTURE_DIR,
      name: "InfoIcon",
    });
    const ref = createRef<SVGSVGElement>();

    // when
    const { container } = render(
      createElement(InfoIcon, {
        className: "size-4 text-fg-muted",
        id: "info",
        ref,
      }),
    );

    // then
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("class")).toBe("size-4 text-fg-muted");
    expect(svg?.getAttribute("id")).toBe("info");
    expect(ref.current).toBe(svg);
  });

  it("Icon이 없으면 진입점은 createIcon만 내보낸다", async () => {
    // given
    const svgDir = await writeSvgDir({ ".gitkeep": "" });

    // when
    const icons = await importBuiltIcons(svgDir);

    // then
    expect(Object.keys(icons)).toEqual(["createIcon"]);
  });

  it("규칙을 어긴 SVG가 있으면 IconValidationError를 던진다", async () => {
    // given
    const svgDir = await writeSvgDir({
      "Chevron_Down.svg":
        '<svg width="16" height="16" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><text>A</text></svg>',
    });

    // when
    const building = importBuiltIcons(svgDir);

    // then
    await expect(building).rejects.toThrow(IconValidationError);
  });
});

const FIXTURE_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../fixtures",
);
