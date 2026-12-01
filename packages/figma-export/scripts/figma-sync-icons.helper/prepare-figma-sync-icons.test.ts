import { describe, expect, it } from "vitest";
import { encodeFileBundle } from "../../src/index.ts";
import { readIconExportFixture } from "../../__test__/icon-export-fixture.ts";
import { prepareFigmaSyncIcons } from "./prepare-figma-sync-icons.ts";

describe(prepareFigmaSyncIcons.name, () => {
  it("검증을 통과하면 쓸 SVG와 main과 비교한 Icon 변경 목록을 PR 본문으로 돌려준다", async () => {
    // given: Figma에서 check의 선을 굵게 하고, x를 지우고, x와 같은 모양의 close를 더했다
    const base = await readIconExportFixture();
    const { "x.svg": x = "", ...rest } = base;
    const files = { ...editCheck(rest), "close.svg": x };

    // when
    const result = await prepareFigmaSyncIcons({
      input: await encodeFileBundle(files),
      title: TITLE,
      base,
    });

    // then
    expect(result).toEqual({
      ok: true,
      files,
      body: [
        "Figma `Icons` 페이지의 Icon을 `figma-sync-icons` workflow로 동기화한다. 아래는 `main`의 아이콘 SVG와 Icon 단위로 비교한 변경 목록이다.",
        "",
        "## 추가 (1)",
        "",
        "- `close`",
        "",
        "## 변경 (1)",
        "",
        "- `check`",
        "",
        "## 삭제 (1)",
        "",
        "- `x`",
        "",
      ].join("\n"),
    });
  });

  it("아이콘 형식 검증에 실패하면 위반을 모두 돌려준다", async () => {
    // given: Icon 하나를 16×16으로 만들고, 아이콘 폴더 밖을 가리키는 파일을 넣었다
    const base = await readIconExportFixture();
    const files = {
      ...base,
      "check.svg": (base["check.svg"] ?? "").replace(
        'width="24" height="24"',
        'width="16" height="16"',
      ),
      "../../package.json": "{}",
    };

    // when
    const result = await prepareFigmaSyncIcons({
      input: await encodeFileBundle(files),
      title: TITLE,
      base,
    });

    // then
    expect(result).toEqual({
      ok: false,
      errors: [
        expect.stringMatching(/^\.\.\/\.\.\/package\.json \[icon-name\]/),
        expect.stringMatching(/^\.\.\/\.\.\/package\.json \[icon-svg\]/),
        expect.stringMatching(/^check\.svg \[icon-size\]/),
      ],
    });
  });

  it.each([
    "feat: Figma 아이콘을 동기화한다",
    "feat(tokens): Figma 아이콘을 동기화한다",
    "chore(icons): Figma 아이콘을 동기화한다",
    "feat(icons):",
    "feat(icons): 첫 줄\n둘째 줄",
  ])("제목이 (icons) scope의 feat/fix가 아니면 실패한다: %j", async (title) => {
    // given
    const base = await readIconExportFixture();

    // when
    const result = await prepareFigmaSyncIcons({
      input: await encodeFileBundle(editCheck(base)),
      title,
      base,
    });

    // then
    expect(result).toEqual({
      ok: false,
      errors: [expect.stringContaining("PR 제목")],
    });
  });

  it("Icon을 지웠을 때 쓰는 ! 제목과 fix 제목을 받는다", async () => {
    // given
    const base = await readIconExportFixture();
    const input = await encodeFileBundle(editCheck(base));

    // when
    const results = await Promise.all(
      [
        "feat(icons)!: Figma 아이콘을 동기화한다",
        "fix(icons): Figma 아이콘을 동기화한다",
      ].map((title) => prepareFigmaSyncIcons({ input, title, base })),
    );

    // then
    expect(results.map((result) => result.ok)).toEqual([true, true]);
  });

  it("제목과 SVG가 모두 잘못됐으면 이유를 함께 돌려준다", async () => {
    // given
    const base = await readIconExportFixture();
    const files = { ...base, "Check.svg": base["check.svg"] ?? "" };

    // when
    const result = await prepareFigmaSyncIcons({
      input: await encodeFileBundle(files),
      title: "feat: 아이콘",
      base,
    });

    // then
    expect(result).toEqual({
      ok: false,
      errors: [
        expect.stringContaining("PR 제목"),
        expect.stringContaining("Check.svg [icon-name]"),
      ],
    });
  });

  it("main과 비교해 바뀐 Icon이 없으면 실패한다", async () => {
    // given: 속성 순서와 float 표기만 다르고 그림은 같다
    const base = await readIconExportFixture();
    const files = {
      ...base,
      "check.svg": (base["check.svg"] ?? "")
        .replace('d="M20 6L9 17L4 12"', 'd="M20.0000001 6L9 17L4 12"')
        .replace(
          'stroke-linecap="round" stroke-linejoin="round"',
          'stroke-linejoin="round" stroke-linecap="round"',
        ),
    };

    // when
    const result = await prepareFigmaSyncIcons({
      input: await encodeFileBundle(files),
      title: TITLE,
      base,
    });

    // then
    expect(result).toEqual({
      ok: false,
      errors: ["main과 비교해 바뀐 Icon이 없다"],
    });
  });

  it.each([
    ["빈 묶음", {}],
    ["`.`으로 시작하는 파일만 있는 묶음", { ".DS_Store": "" }],
  ])(
    "Icon이 하나도 없는 묶음은 main의 Icon을 모두 지우지 않고 실패한다: %s",
    async (_, files) => {
      // given
      const base = await readIconExportFixture();

      // when
      const result = await prepareFigmaSyncIcons({
        input: await encodeFileBundle(files),
        title: "feat(icons)!: Figma 아이콘을 동기화한다",
        base,
      });

      // then
      expect(result).toEqual({
        ok: false,
        errors: [EMPTY_BUNDLE_ERROR],
      });
    },
  );

  it("Icon이 없는 묶음은 main에도 아이콘 SVG가 없을 때 변경 없음이 아니라 빈 묶음으로 실패한다", async () => {
    // when
    const result = await prepareFigmaSyncIcons({
      input: await encodeFileBundle({}),
      title: TITLE,
      base: {},
    });

    // then
    expect(result).toEqual({ ok: false, errors: [EMPTY_BUNDLE_ERROR] });
  });

  it("main에 아이콘 SVG가 없으면 모든 Icon이 추가다", async () => {
    // given
    const files = await readIconExportFixture();

    // when
    const result = await prepareFigmaSyncIcons({
      input: await encodeFileBundle(files),
      title: TITLE,
      base: {},
    });

    // then
    expect(result).toEqual({
      ok: true,
      files,
      body: expect.stringContaining("## 추가 (12)"),
    });
  });

  it("`.`으로 시작하는 파일은 쓸 파일에서 뺀다", async () => {
    // given
    const base = await readIconExportFixture();
    const files = editCheck(base);

    // when
    const result = await prepareFigmaSyncIcons({
      input: await encodeFileBundle({ ...files, ".DS_Store": "" }),
      title: TITLE,
      base,
    });

    // then
    expect(result).toMatchObject({ ok: true, files });
  });

  it("input이 파일 묶음이 아니면 실패한다", async () => {
    // given
    const base = await readIconExportFixture();

    // when
    const result = await prepareFigmaSyncIcons({
      input: "not base64!",
      title: TITLE,
      base,
    });

    // then
    expect(result).toEqual({
      ok: false,
      errors: [expect.stringMatching(/^\[dispatch-input\] /)],
    });
  });
});

const TITLE = "feat(icons): Figma 아이콘을 동기화한다";

const EMPTY_BUNDLE_ERROR =
  "묶음에 Icon이 하나도 없다. Icon을 모두 지우려면 workflow가 아니라 PR을 직접 연다";

/** check의 선을 굵게 한 묶음. main과 비교해 Icon 하나가 바뀐 export다 */
const editCheck = (files: Record<string, string>): Record<string, string> => ({
  ...files,
  "check.svg": (files["check.svg"] ?? "").replace(
    'stroke-width="2"',
    'stroke-width="3"',
  ),
});
