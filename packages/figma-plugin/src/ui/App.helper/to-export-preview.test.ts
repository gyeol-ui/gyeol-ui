import { describe, expect, it } from "vitest";
import { readFigmaExportFixture } from "../__test__/figma-fixture.ts";
import { findSyncBlockReason, toExportPreview, toHex } from "./App.helper.ts";

describe(toExportPreview.name, () => {
  it("내보낸 파일이 main과 토큰 단위로 같으면 변경 없음이다", async () => {
    // given
    const files = await readFigmaExportFixture();

    // when
    const preview = toExportPreview({ files, main: { ok: true, files } });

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
    const preview = toExportPreview({ files, main: { ok: true, files: main } });

    // then
    expect(preview).toEqual({
      status: "main-unavailable",
      reason:
        "main의 토큰 파일이 규칙을 1곳에서 어겨 비교할 수 없다. 첫 위반: Semantic/dark.tokens.json [token-files] 파일이 없다",
    });
  });
});

describe(findSyncBlockReason.name, () => {
  it("main과 다른 토큰이 있으면 막지 않는다", () => {
    // given, when
    const reason = findSyncBlockReason({
      status: "changed",
      files: {},
      diff: {
        added: [],
        removed: [],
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

    // then
    expect(reason).toBeUndefined();
  });

  it.each([
    [{ status: "unchanged" }, "main과 다른 토큰이 없다."],
    [
      {
        status: "invalid",
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "bg-surface",
            rule: "semantic-alias",
            detail: "실제 값이다",
          },
        ],
      },
      "규칙 위반을 Figma에서 고친 뒤 다시 읽는다.",
    ],
    [
      {
        status: "main-unavailable",
        reason: "GitHub에 연결하지 못했다(Failed to fetch).",
      },
      "main과 비교하지 못했다.",
    ],
    [
      {
        status: "failed",
        problems: ["Component collection은 내보내지 않는다"],
      },
      "Variables를 내보낼 수 없다.",
    ],
    [{ status: "reading" }, "Variables를 읽는 중이다."],
    [{ status: "comparing" }, "main과 비교하는 중이다."],
  ] as const)("%o 상태면 막고 이유를 돌려준다", (state, expected) => {
    // given, when
    const reason = findSyncBlockReason(state);

    // then
    expect(reason).toBe(expected);
  });
});

describe(toHex.name, () => {
  it("sRGB components(0–1)를 반올림해 대문자 #RRGGBB로 쓴다", () => {
    // given, when
    const hex = toHex([1, 0.5, 0.0627]);

    // then
    expect(hex).toBe("#FF8010");
  });
});

/** 파일 묶음에서 파일 하나의 JSON을 고친 새 묶음을 돌려준다 */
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
