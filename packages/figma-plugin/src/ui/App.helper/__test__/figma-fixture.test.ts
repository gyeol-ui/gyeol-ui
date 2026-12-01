import { FIGMA_TOKEN_FILES } from "@gyeol-ui/figma-export";
import { describe, expect, it } from "vitest";
import {
  readFigmaExportFixture,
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
