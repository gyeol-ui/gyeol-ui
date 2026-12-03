import { describe, expect, it } from "vitest";
import { diffFigmaTokens, FIGMA_TOKEN_FILES } from "./index.ts";
import { editTokenFile } from "../__test__/edit-token-file.ts";
import { readFigmaExportFixture } from "../__test__/figma-export-fixture.ts";
import { toComposedColor } from "./__test__/token-fixture.ts";

describe(diffFigmaTokens.name, () => {
  it("같은 묶음 두 개를 넣으면 빈 결과를 돌려준다", async () => {
    // given
    const files = await readFigmaExportFixture();

    // when
    const diff = diffFigmaTokens({ before: files, after: files });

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
    const diff = diffFigmaTokens({ before, after });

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
    const diff = diffFigmaTokens({ before, after });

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
    // given: light의 fg-default가 color/gray/900 대신 color/gray/700을 가리킨다
    const before = await readFigmaExportFixture();
    const after = editTokenFile({
      files: before,
      file: FIGMA_TOKEN_FILES.semantic.light,
      edit: (json) => {
        json["fg-default"].$extensions[
          "com.figma.aliasData"
        ].targetVariableName = "color/gray/700";
      },
    });

    // when
    const diff = diffFigmaTokens({ before, after });

    // then
    expect(diff.changed).toEqual([
      {
        collection: "Semantic",
        mode: "light",
        path: "fg-default",
        before: { kind: "alias", target: "color.gray.900" },
        after: { kind: "alias", target: "color.gray.700" },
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
    const diff = diffFigmaTokens({ before, after });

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
    const diff = diffFigmaTokens({ before, after });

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
    const diff = diffFigmaTokens({ before, after });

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

describe(`${diffFigmaTokens.name}의 Style`, () => {
  it("Style 하나에서 한 필드가 가리키는 변수가 바뀌면 그 Style 토큰의 값 변경으로 필드마다의 참조 대상을 돌려준다", async () => {
    // given: body/md의 fontSize를 font.size.md에서 font.size.sm으로 바꾼다
    const before = await readFilesWithStyle({
      typography: { body: { md: toBodyMd("{font.size.md}") } },
    });
    const after = await readFilesWithStyle({
      typography: { body: { md: toBodyMd("{font.size.sm}") } },
    });

    // when
    const diff = diffFigmaTokens({ before, after });

    // then
    const fields = {
      fontFamily: "font.family.sans",
      fontWeight: "font.weight.regular",
      lineHeight: "font.line-height.md",
      letterSpacing: "font.letter-spacing.normal",
    };
    expect(diff).toEqual({
      added: [],
      removed: [],
      changed: [
        {
          collection: "Style",
          mode: "default",
          path: "typography.body.md",
          before: {
            kind: "typography",
            fields: { ...fields, fontSize: "font.size.md" },
          },
          after: {
            kind: "typography",
            fields: { ...fields, fontSize: "font.size.sm" },
          },
        },
      ],
    });
  });

  it("before의 Style 파일이 비어 있으면 after의 Style 토큰을 모두 추가로 돌려준다", async () => {
    // given: Style이 없는 Figma에서 내보낸 Style 파일은 빈 객체다
    const before = await readFilesWithStyle({});
    const after = await readFilesWithStyle({
      shadow: {
        raised: RAISED,
        modal: { ...RAISED, $value: [RAISED.$value, RAISED.$value] },
      },
    });

    // when
    const diff = diffFigmaTokens({ before, after });

    // then
    const layer = {
      color: "shadow-default",
      offsetX: "shadow.offset-x.none",
      offsetY: "shadow.offset-y.sm",
      blur: "shadow.blur.sm",
      spread: "shadow.spread.none",
    };
    expect(diff).toEqual({
      added: [
        {
          collection: "Style",
          mode: "default",
          path: "shadow.raised",
          value: { kind: "shadow", layers: [layer] },
        },
        {
          collection: "Style",
          mode: "default",
          path: "shadow.modal",
          value: { kind: "shadow", layers: [layer, layer] },
        },
      ],
      removed: [],
      changed: [],
    });
  });
});

/** 글자와 그림자 Primitive, Semantic `shadow-default`를 더하고 Style 파일을 `style`로 바꾼 묶음 */
async function readFilesWithStyle(
  style: Record<string, unknown>,
): Promise<Record<string, string>> {
  let files = editTokenFile({
    files: await readFigmaExportFixture(),
    file: FIGMA_TOKEN_FILES.primitive,
    edit: (json) => {
      json.font = {
        family: { sans: { $type: "string", $value: "Pretendard" } },
        size: {
          sm: { $type: "number", $value: 14 },
          md: { $type: "number", $value: 16 },
        },
        "line-height": { md: { $type: "number", $value: 24 } },
        weight: { regular: { $type: "number", $value: 400 } },
        "letter-spacing": { normal: { $type: "number", $value: 0 } },
      };
      json.shadow = {
        "offset-x": { none: { $type: "number", $value: 0 } },
        "offset-y": { sm: { $type: "number", $value: 1 } },
        blur: { sm: { $type: "number", $value: 2 } },
        spread: { none: { $type: "number", $value: 0 } },
      };
    },
  });
  for (const file of Object.values(FIGMA_TOKEN_FILES.semantic)) {
    files = editTokenFile({
      files,
      file,
      edit: (json) => {
        json["shadow-default"] = toComposedColor({
          targetVariableName: "color/gray/950",
          opacity: 10,
        });
      },
    });
  }
  return { ...files, [FIGMA_TOKEN_FILES.style]: JSON.stringify(style) };
}

const toBodyMd = (fontSize: string) => ({
  $type: "typography",
  $value: {
    fontFamily: "{font.family.sans}",
    fontSize,
    fontWeight: "{font.weight.regular}",
    lineHeight: "{font.line-height.md}",
    letterSpacing: "{font.letter-spacing.normal}",
  },
});

const RAISED = {
  $type: "shadow",
  $value: {
    color: "{shadow-default}",
    offsetX: "{shadow.offset-x.none}",
    offsetY: "{shadow.offset-y.sm}",
    blur: "{shadow.blur.sm}",
    spread: "{shadow.spread.none}",
  },
};
