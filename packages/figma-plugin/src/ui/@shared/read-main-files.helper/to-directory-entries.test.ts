import { describe, expect, it } from "vitest";
import { toDirectoryEntries } from "./to-directory-entries.ts";

describe(toDirectoryEntries.name, () => {
  it("디렉터리 목록 응답에서 파일의 이름과 git blob SHA만 꺼낸다", () => {
    // given, when
    const entries = toDirectoryEntries([
      {
        name: ".gitkeep",
        path: "packages/icons/svg/.gitkeep",
        sha: "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391",
        type: "file",
      },
      {
        name: "minus.svg",
        path: "packages/icons/svg/minus.svg",
        sha: "010aed669f25743efac3bd41359cefba6b2fe051",
        type: "file",
      },
      {
        name: "nested",
        path: "packages/icons/svg/nested",
        sha: "4b825dc642cb6eb9a060e54bf8d69288fbee4904",
        type: "dir",
      },
    ]);

    // then
    expect(entries).toEqual([
      { name: ".gitkeep", sha: "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391" },
      { name: "minus.svg", sha: "010aed669f25743efac3bd41359cefba6b2fe051" },
    ]);
  });

  it("디렉터리 목록이 아니면(파일 하나의 응답 등) undefined다", () => {
    // given, when
    const entries = toDirectoryEntries({
      name: "svg",
      path: "packages/icons/svg",
      sha: "010aed669f25743efac3bd41359cefba6b2fe051",
      type: "file",
    });

    // then
    expect(entries).toBeUndefined();
  });
});
