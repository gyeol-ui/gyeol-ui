import { FIGMA_TOKEN_FILES } from "@gyeol-ui/figma-export";
import { describe, expect, it } from "vitest";
import {
  readFigmaExportFixture,
  readIconExportFixture,
  readSnapshotFixture,
} from "./figma-fixture.ts";

describe(readSnapshotFixture.name, () => {
  it("Plugin API 스냅샷의 collection과 variable을 읽는다", async () => {
    // given, when
    const snapshot = await readSnapshotFixture();

    // then
    expect(snapshot.collections.map(({ name }) => name)).toEqual([
      "Primitive",
      "Semantic",
    ]);
    expect(snapshot.variables).toHaveLength(31);
  });
});

describe(readFigmaExportFixture.name, () => {
  it("세 파일을 토큰 폴더 기준 경로로 묶어 텍스트로 읽는다", async () => {
    // given, when
    const files = await readFigmaExportFixture();

    // then
    expect(Object.keys(files)).toEqual([
      FIGMA_TOKEN_FILES.primitive,
      FIGMA_TOKEN_FILES.semantic.light,
      FIGMA_TOKEN_FILES.semantic.dark,
    ]);
    expect(files[FIGMA_TOKEN_FILES.semantic.dark]).toContain(
      '"com.figma.modeName": "dark"',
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
