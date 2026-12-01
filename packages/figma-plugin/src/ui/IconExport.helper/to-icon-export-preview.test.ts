import { describe, expect, it } from "vitest";
import { readIconExportFixture } from "../__test__/figma-fixture.ts";
import { toIconExportPreview } from "./to-icon-export-preview.ts";

describe(toIconExportPreview.name, () => {
  it("내보낸 Icon이 main과 같으면 변경 없음이다", async () => {
    // given
    const files = await readIconFiles();

    // when
    const preview = toIconExportPreview({ files, main: { ok: true, files } });

    // then
    expect(preview).toEqual({ status: "unchanged" });
  });

  it("main을 전, 내보낸 Icon을 후로 둔 추가, 삭제, 변경을 바뀌기 전과 후의 SVG와 함께 담는다", async () => {
    // given: 내보낸 쪽에만 plus가 있고, main에만 x가 있고, check의 path가 다르다
    const { "plus.svg": plus, "x.svg": x, ...rest } = await readIconFiles();
    const check = rest["check.svg"] ?? "";
    const editedCheck = check.replace(
      'd="M20 6L9 17L4 12"',
      'd="M20 6L9 17L3 11"',
    );
    const exported = {
      ...rest,
      "check.svg": editedCheck,
      "plus.svg": plus ?? "",
    };
    const main = { ...rest, "x.svg": x ?? "" };

    // when
    const preview = toIconExportPreview({
      files: exported,
      main: { ok: true, files: main },
    });

    // then
    expect(preview).toEqual({
      status: "changed",
      files: exported,
      diff: {
        added: [{ name: "plus", svg: plus }],
        removed: [{ name: "x", svg: x }],
        changed: [{ name: "check", before: check, after: editedCheck }],
      },
    });
  });

  it("main에 아이콘 SVG가 아직 없으면(첫 동기화) 모든 Icon이 추가다", async () => {
    // given
    const files = await readIconFiles();

    // when
    const preview = toIconExportPreview({
      files,
      main: { ok: true, files: {} },
    });

    // then
    expect(preview.status).toBe("changed");
    if (preview.status !== "changed") return;
    expect(preview.diff.added).toHaveLength(12);
    expect(preview.diff.removed).toEqual([]);
    expect(preview.diff.changed).toEqual([]);
  });

  it("main을 읽지 못했으면 비교하지 않고 이유를 담는다", async () => {
    // given
    const files = await readIconFiles();

    // when
    const preview = toIconExportPreview({
      files,
      main: { ok: false, reason: "GitHub에 연결하지 못했다(Failed to fetch)." },
    });

    // then
    expect(preview).toEqual({
      status: "main-unavailable",
      reason: "GitHub에 연결하지 못했다(Failed to fetch).",
    });
  });

  it("main의 아이콘 SVG가 규칙을 어기면 비교하지 않고 첫 위반을 알려 준다", async () => {
    // given
    const files = await readIconFiles();

    // when
    const preview = toIconExportPreview({
      files,
      main: { ok: true, files: { ...files, "README.md": "# 아이콘" } },
    });

    // then
    expect(preview).toEqual({
      status: "main-unavailable",
      reason:
        "main의 아이콘 SVG가 규칙을 2곳에서 어겨 비교할 수 없다. 첫 위반: README.md [icon-name] 파일 이름은 폴더 없이 영문 소문자로 시작하는 kebab-case(소문자, 숫자, -)에 .svg를 붙인 것이어야 한다",
    });
  });
});

/** fixture의 Icon을 아이콘 SVG 묶음(`<이름>.svg` → SVG)으로 읽는다 */
async function readIconFiles(): Promise<Record<string, string>> {
  const icons = await readIconExportFixture();
  return Object.fromEntries(icons.map(({ name, svg }) => [`${name}.svg`, svg]));
}
