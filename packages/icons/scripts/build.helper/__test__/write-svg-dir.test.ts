import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { writeSvgDir } from "./write-svg-dir.ts";

describe(writeSvgDir.name, () => {
  it("넘긴 파일을 임시 폴더에 쓴다", async () => {
    // given, when
    const svgDir = await writeSvgDir({
      "check.svg": "<svg/>",
      ".gitkeep": "",
    });

    // then
    expect((await readdir(svgDir)).toSorted()).toEqual([
      ".gitkeep",
      "check.svg",
    ]);
    expect(await readFile(join(svgDir, "check.svg"), "utf8")).toBe("<svg/>");
  });
});
