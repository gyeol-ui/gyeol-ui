import { readdir, readFile } from "node:fs/promises";

/**
 * Figma `Icons` 페이지에서 뜬 SVG fixture(2026-12, fixtures/icons/)를 "파일 이름 → SVG 문자열" 묶음으로 읽는다.
 * 다시 뜨는 방법은 이 패키지 README의 "개발"에 있다.
 * @example
 * await readIconExportFixture()
 * // { "check.svg": "<svg width=\"24\" height=\"24\" …", "chevron-down.svg": "…", … }
 */
export async function readIconExportFixture(): Promise<Record<string, string>> {
  const names = (await readdir(ICON_FIXTURE_DIR))
    .filter((name) => name.endsWith(".svg"))
    .toSorted();
  return Object.fromEntries(
    await Promise.all(
      names.map(async (name) => [
        name,
        await readFile(new URL(name, ICON_FIXTURE_DIR), "utf8"),
      ]),
    ),
  );
}

const ICON_FIXTURE_DIR = new URL("../fixtures/icons/", import.meta.url);
