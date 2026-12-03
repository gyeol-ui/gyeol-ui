import { describe, expect, it } from "vitest";
import { FIGMA_TOKEN_FILES } from "@gyeol-ui/figma-export";
import {
  readFigmaExportFixture,
  readSnapshotFixture,
} from "../__test__/figma-fixture.ts";
import { toFigmaExport, UnsupportedVariablesError } from "./to-figma-export.ts";
import { UnsupportedStylesError } from "./to-style-file.ts";
import type {
  SnapshotEffectStyle,
  SnapshotTextStyle,
  TokenSourceSnapshot,
} from "../../../@shared/styles-snapshot.type.ts";

describe(toFigmaExport.name, () => {
  it("Plugin API 스냅샷을 같은 순간의 Figma 기본 export와 바이트 단위로 같은 Variables 파일 세 개와 Style 기대값과 같은 Style 파일로 바꾼다", async () => {
    // given
    const snapshot = await readSnapshotFixture();
    const expected = await readFigmaExportFixture();

    // when
    const files = toFigmaExport(snapshot);

    // then
    expect(files).toEqual(expected);
  });

  it("Style이 없으면 빈 Style 파일을 쓰고 Variables 파일은 그대로 쓴다", async () => {
    // given
    const snapshot = {
      ...(await readSnapshotFixture()),
      textStyles: [],
      effectStyles: [],
    };
    const expected = await readFigmaExportFixture();

    // when
    const files = toFigmaExport(snapshot);

    // then
    expect(files).toEqual({ ...expected, [FIGMA_TOKEN_FILES.style]: "{}" });
  });

  it("Style에 바인딩해야 하는 필드가 바인딩되지 않았으면 Style 이름과 필드 이름을 담은 오류를 낸다", async () => {
    // given: body/md의 lineHeight, raised의 radius 바인딩을 푼다
    const snapshot = await readSnapshotFixture();
    delete findTextStyle({ snapshot, name: "body/md" }).boundVariables
      .lineHeight;
    delete findEffectStyle({ snapshot, name: "raised" }).effects[0]!
      .boundVariables.radius;

    // when
    const convert = () => toFigmaExport(snapshot);

    // then
    expect(convert).toThrow(
      new UnsupportedStylesError([
        "Text Style body/md: lineHeight 필드가 변수에 바인딩되지 않았다",
        "Effect Style raised: 효과 1의 radius 필드가 변수에 바인딩되지 않았다",
      ]),
    );
  });

  it("Text Style의 fontStyle이 바인딩돼 있으면 fontWeight 숫자 변수로 바인딩하라는 오류를 낸다", async () => {
    // given: Figma는 fontStyle을 바인딩하면 fontWeight 바인딩을 푼다
    const snapshot = await readSnapshotFixture();
    const style = findTextStyle({ snapshot, name: "heading/md" });
    delete style.boundVariables.fontWeight;
    style.boundVariables.fontStyle = {
      type: "VARIABLE_ALIAS",
      id: "VariableID:58:2",
    };

    // when
    const convert = () => toFigmaExport(snapshot);

    // then
    expect(convert).toThrow(
      new UnsupportedStylesError([
        "Text Style heading/md: fontStyle 필드가 바인딩되어 있다. fontWeight 숫자 변수로 바인딩하세요",
        "Text Style heading/md: fontWeight 필드가 변수에 바인딩되지 않았다",
      ]),
    );
  });

  it("Text Style의 paragraphSpacing이나 paragraphIndent가 0이 아니면 오류를 낸다", async () => {
    // given
    const snapshot = await readSnapshotFixture();
    findTextStyle({ snapshot, name: "body/lg" }).paragraphSpacing = 8;
    findTextStyle({ snapshot, name: "caption/md" }).paragraphIndent = 4;

    // when
    const convert = () => toFigmaExport(snapshot);

    // then
    expect(convert).toThrow(
      new UnsupportedStylesError([
        "Text Style body/lg: paragraphSpacing 값이 0이 아니다(8). 0으로 둔다",
        "Text Style caption/md: paragraphIndent 값이 0이 아니다(4). 0으로 둔다",
      ]),
    );
  });

  it("Effect Style에 INNER_SHADOW나 그림자가 아닌 효과가 있으면 오류를 낸다", async () => {
    // given: overlay를 inner shadow로 바꾸고, modal에 layer blur를 더한다
    const snapshot = await readSnapshotFixture();
    findEffectStyle({ snapshot, name: "overlay" }).effects[0]!.type =
      "INNER_SHADOW";
    findEffectStyle({ snapshot, name: "modal" }).effects.push({
      type: "LAYER_BLUR",
      boundVariables: {},
    });

    // when
    const convert = () => toFigmaExport(snapshot);

    // then
    expect(convert).toThrow(
      new UnsupportedStylesError([
        "Effect Style overlay: 효과 1의 type이 INNER_SHADOW다. DROP_SHADOW만 쓴다",
        "Effect Style modal: 효과 2의 type이 LAYER_BLUR다. DROP_SHADOW만 쓴다",
      ]),
    );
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

const findTextStyle = ({
  snapshot,
  name,
}: {
  snapshot: TokenSourceSnapshot;
  name: string;
}): SnapshotTextStyle => {
  const style = snapshot.textStyles.find((s) => s.name === name);
  if (style === undefined) throw new Error(`Text Style ${name}이 없다`);
  return style;
};

const findEffectStyle = ({
  snapshot,
  name,
}: {
  snapshot: TokenSourceSnapshot;
  name: string;
}): SnapshotEffectStyle => {
  const style = snapshot.effectStyles.find((s) => s.name === name);
  if (style === undefined) throw new Error(`Effect Style ${name}이 없다`);
  return style;
};
