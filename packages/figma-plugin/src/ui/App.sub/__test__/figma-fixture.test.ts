import { FIGMA_TOKEN_FILES } from "@gyeol-ui/figma-export";
import { describe, expect, it } from "vitest";
import {
  readFigmaExportFixture,
  readIconExportFixture,
  readIconFilesFixture,
  readSnapshotFixture,
} from "./figma-fixture.ts";

describe(readSnapshotFixture.name, () => {
  it("Plugin API 스냅샷의 collection, variable, Text Style, Effect Style을 읽는다", async () => {
    // given, when
    const snapshot = await readSnapshotFixture();

    // then
    expect(snapshot.collections.map(({ name }) => name)).toEqual([
      "Primitive",
      "Semantic",
    ]);
    expect(snapshot.variables).toHaveLength(69);
    expect(snapshot.textStyles.map(({ name }) => name)).toEqual([
      "heading/xl",
      "heading/lg",
      "heading/md",
      "heading/sm",
      "body/lg",
      "body/md",
      "body/sm",
      "label/md",
      "label/sm",
      "caption/md",
    ]);
    expect(snapshot.effectStyles.map(({ name }) => name)).toEqual([
      "raised",
      "overlay",
      "modal",
    ]);
  });
});

describe(readFigmaExportFixture.name, () => {
  it("기본 export 세 파일과 Style 파일을 토큰 폴더 기준 경로로 묶어 텍스트로 읽는다", async () => {
    // given, when
    const files = await readFigmaExportFixture();

    // then
    expect(Object.keys(files)).toEqual([
      FIGMA_TOKEN_FILES.primitive,
      FIGMA_TOKEN_FILES.semantic.light,
      FIGMA_TOKEN_FILES.semantic.dark,
      FIGMA_TOKEN_FILES.style,
    ]);
    expect(files[FIGMA_TOKEN_FILES.semantic.dark]).toContain(
      '"com.figma.modeName": "dark"',
    );
    expect(files[FIGMA_TOKEN_FILES.style]).toMatch(
      /^\{\n  "typography": \{\n    "heading": \{/,
    );
  });
});

describe(readIconExportFixture.name, () => {
  it("Icons 페이지에서 뜬 SVG를 컴포넌트 이름과 SVG 문자열 목록으로 읽는다", async () => {
    // given, when
    const icons = await readIconExportFixture();

    // then
    expect(icons.map(({ name }) => name)).toEqual([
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
    expect(icons[0]?.svg).toMatch(/^<svg width="24" height="24"/);
  });
});

describe(readIconFilesFixture.name, () => {
  it("Icon마다 컴포넌트 이름에 .svg를 붙인 파일 이름으로 SVG를 묶는다", async () => {
    // given, when
    const files = await readIconFilesFixture();

    // then
    expect(Object.keys(files)).toHaveLength(12);
    expect(files["minus.svg"]).toBe(
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M5 12H19" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="black"/>
</svg>
`,
    );
  });
});
