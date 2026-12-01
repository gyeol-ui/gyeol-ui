import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { importBuiltIcon, importBuiltIcons } from "./import-built-icons.ts";

describe(importBuiltIcons.name, () => {
  it("빌드한 진입점의 export를 돌려준다", async () => {
    // given, when
    const icons = await importBuiltIcons(FIXTURE_DIR);

    // then
    expect(icons).toHaveProperty("createIcon");
    expect(icons).toHaveProperty("ChevronDownIcon");
  });
});

describe(importBuiltIcon.name, () => {
  it("이름이 같은 Icon 컴포넌트를 돌려준다", async () => {
    // given, when
    const icon = await importBuiltIcon({
      svgDir: FIXTURE_DIR,
      name: "InfoIcon",
    });

    // then
    expect(icon.displayName).toBe("InfoIcon");
  });

  it("없는 이름이면 던진다", async () => {
    // given, when
    const importing = importBuiltIcon({
      svgDir: FIXTURE_DIR,
      name: "NopeIcon",
    });

    // then
    await expect(importing).rejects.toThrow("NopeIcon");
  });
});

const FIXTURE_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../fixtures",
);
