import { describe, expect, it } from "vitest";
import {
  diffFigmaTokens,
  FIGMA_TOKEN_FILES,
  parseFigmaTokens,
} from "./index.ts";
import { editTokenFile } from "../__test__/edit-token-file.ts";
import { readFigmaExportFixture } from "../__test__/figma-export-fixture.ts";

describe(diffFigmaTokens.name, () => {
  it("같은 묶음 두 개를 넣으면 빈 결과를 돌려준다", async () => {
    // given
    const files = await readFigmaExportFixture();

    // when
    const diff = diffFigmaTokens({
      before: parseFigmaTokens(files),
      after: parseFigmaTokens(files),
    });

    // then
    expect(diff).toEqual({ added: [], removed: [], changed: [] });
  });

  it("com.figma.variableId나 32비트 float 오차만 다르면 변경이 아니다", async () => {
    // given: 변수를 다시 만들어 id가 바뀌고, 색이 float 오차 없이 적혔다
    const before = await readFigmaExportFixture();
    const after = editTokenFile({
      files: before,
      file: FIGMA_TOKEN_FILES.primitive,
      edit: (json) => {
        const gray50 = json.color.gray["50"];
        gray50.$extensions["com.figma.variableId"] = "VariableID:9:99";
        gray50.$value.components = [0.9804, 0.9804, 0.9804];
      },
    });

    // when
    const diff = diffFigmaTokens({
      before: parseFigmaTokens(before),
      after: parseFigmaTokens(after),
    });

    // then
    expect(diff).toEqual({ added: [], removed: [], changed: [] });
  });

  it("실제 값이 바뀌면 바뀌기 전과 후의 반올림한 값을 돌려준다", async () => {
    // given: color.blue.600을 #2563EB에서 #1D4ED8로 바꾼다
    const before = await readFigmaExportFixture();
    const after = editTokenFile({
      files: before,
      file: FIGMA_TOKEN_FILES.primitive,
      edit: (json) => {
        json.color.blue["600"].$value = {
          colorSpace: "srgb",
          components: [
            0.11372549086809158, 0.30588236451148987, 0.8470588326454163,
          ],
          alpha: 1,
          hex: "#1D4ED8",
        };
      },
    });

    // when
    const diff = diffFigmaTokens({
      before: parseFigmaTokens(before),
      after: parseFigmaTokens(after),
    });

    // then
    expect(diff).toEqual({
      added: [],
      removed: [],
      changed: [
        {
          collection: "Primitive",
          mode: "default",
          path: "color.blue.600",
          before: {
            kind: "color",
            components: [0.1451, 0.3882, 0.9216],
            alpha: 1,
          },
          after: {
            kind: "color",
            components: [0.1137, 0.3059, 0.8471],
            alpha: 1,
          },
        },
      ],
    });
  });

  it("alias의 참조 대상이 바뀌면 값 변경으로 돌려준다", async () => {
    // given: light의 ring-offset이 bg-surface 대신 bg-subtle을 가리킨다
    const before = await readFigmaExportFixture();
    const after = editTokenFile({
      files: before,
      file: FIGMA_TOKEN_FILES.semantic.light,
      edit: (json) => {
        json["ring-offset"].$value = "{bg-subtle}";
      },
    });

    // when
    const diff = diffFigmaTokens({
      before: parseFigmaTokens(before),
      after: parseFigmaTokens(after),
    });

    // then
    expect(diff.changed).toEqual([
      {
        collection: "Semantic",
        mode: "light",
        path: "ring-offset",
        before: { kind: "alias", target: "bg-surface" },
        after: { kind: "alias", target: "bg-subtle" },
      },
    ]);
  });

  it("alias에서 Composed Color로 바뀌면 값 변경으로 돌려준다", async () => {
    // given: dark의 fg-muted를 color/gray/400 alias에서 color/white 60%로 바꾼다
    const before = await readFigmaExportFixture();
    const after = editTokenFile({
      files: before,
      file: FIGMA_TOKEN_FILES.semantic.dark,
      edit: (json) => {
        const fgMuted = json["fg-muted"];
        delete fgMuted.$extensions["com.figma.aliasData"];
        fgMuted.$extensions["com.figma.composedColor"] = {
          colorArg: {
            type: "alias",
            alias: { targetVariableName: "color/white" },
          },
          opacityArg: { type: "number", value: 60 },
        };
      },
    });

    // when
    const diff = diffFigmaTokens({
      before: parseFigmaTokens(before),
      after: parseFigmaTokens(after),
    });

    // then
    expect(diff).toEqual({
      added: [],
      removed: [],
      changed: [
        {
          collection: "Semantic",
          mode: "dark",
          path: "fg-muted",
          before: { kind: "alias", target: "color.gray.400" },
          after: { kind: "composed-color", target: "color.white", opacity: 60 },
        },
      ],
    });
  });

  it("Composed Color의 투명도가 바뀌면 값 변경으로 돌려준다", async () => {
    // given: dark의 border-default의 투명도를 10에서 20으로 바꾼다
    const before = await readFigmaExportFixture();
    const after = editTokenFile({
      files: before,
      file: FIGMA_TOKEN_FILES.semantic.dark,
      edit: (json) => {
        json["border-default"].$extensions[
          "com.figma.composedColor"
        ].opacityArg.value = 20;
      },
    });

    // when
    const diff = diffFigmaTokens({
      before: parseFigmaTokens(before),
      after: parseFigmaTokens(after),
    });

    // then
    expect(diff.changed).toEqual([
      {
        collection: "Semantic",
        mode: "dark",
        path: "border-default",
        before: { kind: "composed-color", target: "color.white", opacity: 10 },
        after: { kind: "composed-color", target: "color.white", opacity: 20 },
      },
    ]);
  });

  it("이름 변경은 삭제 하나와 추가 하나로 돌려준다", async () => {
    // given: Primitive의 spacing.8을 spacing.10으로 바꾼다
    const before = await readFigmaExportFixture();
    const after = editTokenFile({
      files: before,
      file: FIGMA_TOKEN_FILES.primitive,
      edit: (json) => {
        json.spacing["10"] = json.spacing["8"];
        delete json.spacing["8"];
      },
    });

    // when
    const diff = diffFigmaTokens({
      before: parseFigmaTokens(before),
      after: parseFigmaTokens(after),
    });

    // then
    expect(diff).toEqual({
      added: [
        {
          collection: "Primitive",
          mode: "default",
          path: "spacing.10",
          value: { kind: "number", value: 32 },
        },
      ],
      removed: [
        {
          collection: "Primitive",
          mode: "default",
          path: "spacing.8",
          value: { kind: "number", value: 32 },
        },
      ],
      changed: [],
    });
  });
});
