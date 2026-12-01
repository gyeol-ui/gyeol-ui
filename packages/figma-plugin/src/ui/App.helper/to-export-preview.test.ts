import { parseFigmaTokens } from "@gyeol-ui/figma-export";
import { describe, expect, it } from "vitest";
import { readFigmaExportFixture } from "./__test__/figma-fixture.ts";
import { toExportPreview } from "./to-export-preview.ts";

describe(toExportPreview.name, () => {
  it("내보낸 파일이 main과 토큰 단위로 같으면 변경 없음이다", async () => {
    // given
    const files = await readFigmaExportFixture();

    // when
    const preview = toExportPreview({
      files,
      collections: parseFigmaTokens(files),
      main: { ok: true, files },
    });

    // then
    expect(preview).toEqual({ status: "unchanged" });
  });

  it("main과 다르면 main을 전, 내보낸 파일을 후로 둔 추가, 삭제, 값 변경을 담는다", async () => {
    // given: 내보낸 파일에만 spacing.9가 있고, main에만 radius.xl이 있고, main의 spacing.1은 2다
    const files = await readFigmaExportFixture();
    const exported = editJson({
      files,
      file: "Primitive/default.tokens.json",
      edit: (json) => {
        json.spacing["9"] = { ...json.spacing["1"], $value: 36 };
      },
    });
    const main = editJson({
      files,
      file: "Primitive/default.tokens.json",
      edit: (json) => {
        json.spacing["1"].$value = 2;
        json.radius.xl = { ...json.radius.md, $value: 20 };
      },
    });

    // when
    const preview = toExportPreview({
      files: exported,
      collections: parseFigmaTokens(exported),
      main: { ok: true, files: main },
    });

    // then
    expect(preview).toEqual({
      status: "changed",
      files: exported,
      diff: {
        added: [
          {
            collection: "Primitive",
            mode: "default",
            path: "spacing.9",
            value: { kind: "number", value: 36 },
          },
        ],
        removed: [
          {
            collection: "Primitive",
            mode: "default",
            path: "radius.xl",
            value: { kind: "number", value: 20 },
          },
        ],
        changed: [
          {
            collection: "Primitive",
            mode: "default",
            path: "spacing.1",
            before: { kind: "number", value: 2 },
            after: { kind: "number", value: 4 },
          },
        ],
      },
    });
  });

  it("main을 읽지 못했으면 그 이유를 담는다", async () => {
    // given
    const files = await readFigmaExportFixture();

    // when
    const preview = toExportPreview({
      files,
      collections: parseFigmaTokens(files),
      main: { ok: false, reason: "GitHub에 연결하지 못했다(Failed to fetch)." },
    });

    // then
    expect(preview).toEqual({
      status: "main-unavailable",
      reason: "GitHub에 연결하지 못했다(Failed to fetch).",
    });
  });

  it("main의 파일이 규칙을 어기면 비교할 수 없다는 이유를 담는다", async () => {
    // given
    const files = await readFigmaExportFixture();
    const { "Semantic/dark.tokens.json": _, ...main } = files;

    // when
    const preview = toExportPreview({
      files,
      collections: parseFigmaTokens(files),
      main: { ok: true, files: main },
    });

    // then
    expect(preview).toEqual({
      status: "main-unavailable",
      reason:
        "main의 토큰 파일이 규칙을 1곳에서 어겨 비교할 수 없다. 첫 위반: Semantic/dark.tokens.json [token-files] 파일이 없다",
    });
  });
});

function editJson({
  files,
  file,
  edit,
}: {
  files: Record<string, string>;
  file: string;
  edit: (json: Record<string, any>) => void;
}): Record<string, string> {
  const json = JSON.parse(files[file] ?? "");
  edit(json);
  return { ...files, [file]: JSON.stringify(json) };
}
