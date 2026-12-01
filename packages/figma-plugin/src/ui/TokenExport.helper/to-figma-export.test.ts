import { describe, expect, it } from "vitest";
import {
  readFigmaExportFixture,
  readSnapshotFixture,
} from "../__test__/figma-fixture.ts";
import { toFigmaExport, UnsupportedVariablesError } from "./to-figma-export.ts";

describe(toFigmaExport.name, () => {
  it("Plugin API 스냅샷을 같은 순간의 Figma 기본 export와 바이트 단위로 같은 파일 세 개로 바꾼다", async () => {
    // given
    const snapshot = await readSnapshotFixture();
    const expected = await readFigmaExportFixture();

    // when
    const files = toFigmaExport(snapshot);

    // then
    expect(files).toEqual(expected);
  });

  it("Primitive와 Semantic 외의 collection이 있으면 오류를 낸다", async () => {
    // given
    const snapshot = await readSnapshotFixture();
    snapshot.collections.push({
      id: "VariableCollectionId:9:1",
      key: "component",
      name: "Component",
      defaultModeId: "9:0",
      modes: [{ name: "default", modeId: "9:0" }],
      variableIds: [],
    });

    // when
    const convert = () => toFigmaExport(snapshot);

    // then
    expect(convert).toThrow(
      new UnsupportedVariablesError([
        "Component collection은 내보내지 않는다. Primitive와 Semantic만 둔다",
      ]),
    );
  });

  it("정해진 mode 외의 mode가 있거나 정해진 mode가 없으면 오류를 낸다", async () => {
    // given
    const snapshot = await readSnapshotFixture();
    const [primitive, semantic] = snapshot.collections;
    primitive!.modes = [{ name: "base", modeId: "5:0" }];
    semantic!.modes.push({ name: "high-contrast", modeId: "5:9" });

    // when
    const convert = () => toFigmaExport(snapshot);

    // then
    expect(convert).toThrow(
      new UnsupportedVariablesError([
        "Primitive collection의 mode는 default여야 한다. 지금은 base다",
        "Semantic collection의 mode는 light, dark여야 한다. 지금은 light, dark, high-contrast다",
      ]),
    );
  });

  it("Primitive나 Semantic collection이 없으면 오류를 낸다", async () => {
    // given
    const snapshot = await readSnapshotFixture();
    snapshot.collections = snapshot.collections.filter(
      ({ name }) => name !== "Semantic",
    );

    // when
    const convert = () => toFigmaExport(snapshot);

    // then
    expect(convert).toThrow(
      new UnsupportedVariablesError(["Semantic collection이 없다"]),
    );
  });
});
