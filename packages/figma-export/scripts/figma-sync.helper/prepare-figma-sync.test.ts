import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { encodeFileBundle, FIGMA_TOKEN_FILES } from "../../src/index.ts";
import { editTokenFile } from "../../__test__/edit-token-file.ts";
import { readFigmaExportFixture } from "../../__test__/figma-export-fixture.ts";
import { prepareFigmaSync } from "./prepare-figma-sync.ts";

describe(prepareFigmaSync.name, () => {
  it("검증을 통과하면 input의 파일과 main과 비교한 PR 본문을 돌려준다", async () => {
    // given: Figma에서 color.blue.600을 #2563EB에서 #1D4ED8로 바꿨다
    const base = await readFigmaExportFixture();
    const files = editBlue600(base);

    // when
    const result = await prepareFigmaSync({
      input: await encodeFileBundle(files),
      title: "feat(tokens): Figma 토큰을 동기화한다",
      base,
    });

    // then
    expect(result).toEqual({
      ok: true,
      files,
      body: expect.stringContaining(
        "| Primitive | default | `color.blue.600` | `#2563EB` | `#1D4ED8` |",
      ),
    });
  });

  it("파일이 네 개가 아니면 실패한다", async () => {
    // given: 토큰 폴더 밖의 파일을 하나 더 넣었다
    const base = await readFigmaExportFixture();
    const files = { ...editBlue600(base), "../../package.json": "{}" };

    // when
    const result = await prepareFigmaSync({
      input: await encodeFileBundle(files),
      title: TITLE,
      base,
    });

    // then
    expect(result).toEqual({
      ok: false,
      errors: [expect.stringContaining("../../package.json [token-files]")],
    });
  });

  it("Figma 형식 검증에 실패하면 위반을 모두 돌려준다", async () => {
    // given: light의 fg-default가 없는 토큰을 가리킨다
    const base = await readFigmaExportFixture();
    const files = editTokenFile({
      files: base,
      file: FIGMA_TOKEN_FILES.semantic.light,
      edit: (json) => {
        json["fg-default"].$extensions[
          "com.figma.aliasData"
        ].targetVariableName = "color/missing";
      },
    });

    // when
    const result = await prepareFigmaSync({
      input: await encodeFileBundle(files),
      title: TITLE,
      base,
    });

    // then
    expect(result).toEqual({
      ok: false,
      errors: [
        expect.stringMatching(
          /^Semantic\/light\.tokens\.json fg-default \[reference-exists\]/,
        ),
      ],
    });
  });

  it.each([
    "feat: Figma 토큰을 동기화한다",
    "feat(react): Figma 토큰을 동기화한다",
    "chore(tokens): Figma 토큰을 동기화한다",
    "feat(tokens):",
    "feat(tokens): 첫 줄\n둘째 줄",
  ])(
    "제목이 (tokens) scope의 feat/fix가 아니면 실패한다: %j",
    async (title) => {
      // given
      const base = await readFigmaExportFixture();

      // when
      const result = await prepareFigmaSync({
        input: await encodeFileBundle(editBlue600(base)),
        title,
        base,
      });

      // then
      expect(result).toEqual({
        ok: false,
        errors: [expect.stringContaining("PR 제목")],
      });
    },
  );

  it("토큰을 지웠을 때 쓰는 ! 제목과 fix 제목을 받는다", async () => {
    // given
    const base = await readFigmaExportFixture();
    const input = await encodeFileBundle(editBlue600(base));

    // when
    const results = await Promise.all(
      [
        "feat(tokens)!: Figma 토큰을 동기화한다",
        "fix(tokens): Figma 토큰을 동기화한다",
      ].map((title) => prepareFigmaSync({ input, title, base })),
    );

    // then
    expect(results.map((result) => result.ok)).toEqual([true, true]);
  });

  it("제목과 파일이 모두 잘못됐으면 이유를 함께 돌려준다", async () => {
    // given
    const base = await readFigmaExportFixture();
    const { [FIGMA_TOKEN_FILES.semantic.dark]: _, ...files } = base;

    // when
    const result = await prepareFigmaSync({
      input: await encodeFileBundle(files),
      title: "feat: 토큰",
      base,
    });

    // then
    expect(result).toEqual({
      ok: false,
      errors: [
        expect.stringContaining("PR 제목"),
        expect.stringContaining("[token-files]"),
      ],
    });
  });

  it.each([
    ["base64가 아니면", "not base64!"],
    ["gzip이 아니면", Buffer.from("plain text").toString("base64")],
    ["JSON이 아니면", gzipSync("not json").toString("base64")],
    [
      "파일 경로 → 문자열 객체가 아니면",
      gzipSync(JSON.stringify({ "a.json": 1 })).toString("base64"),
    ],
  ])("input이 %s 실패한다", async (_, input) => {
    // given
    const base = await readFigmaExportFixture();

    // when
    const result = await prepareFigmaSync({ input, title: TITLE, base });

    // then
    expect(result).toEqual({
      ok: false,
      errors: [expect.stringMatching(/^\[dispatch-input\] /)],
    });
  });

  it("main과 비교해 바뀐 토큰이 없으면 실패한다", async () => {
    // given: variable id만 바뀌어 JSON은 다르지만 토큰의 의미는 같다
    const base = await readFigmaExportFixture();
    const files = editTokenFile({
      files: base,
      file: FIGMA_TOKEN_FILES.primitive,
      edit: (json) => {
        json.color.gray["50"].$extensions["com.figma.variableId"] =
          "VariableID:9:99";
      },
    });

    // when
    const result = await prepareFigmaSync({
      input: await encodeFileBundle(files),
      title: TITLE,
      base,
    });

    // then
    expect(result).toEqual({
      ok: false,
      errors: ["main과 비교해 바뀐 토큰이 없다"],
    });
  });
});

const TITLE = "feat(tokens): Figma 토큰을 동기화한다";

const editBlue600 = (files: Record<string, string>): Record<string, string> =>
  editTokenFile({
    files,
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
