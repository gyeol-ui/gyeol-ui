import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { onTestFinished } from "vitest";

/**
 * "파일 이름 → 내용" 묶음으로 임시 원본 SVG 폴더를 만들고 경로를 돌려준다. 폴더는 테스트가 끝나면 지운다.
 * @example
 * await writeSvgDir({ "check.svg": '<svg width="24" …' })
 * // "/var/folders/…/gyeol-icons-svg-a1B2c3" (안에 check.svg가 있다)
 */
export async function writeSvgDir(
  files: Readonly<Record<string, string>>,
): Promise<string> {
  const svgDir = await mkdtemp(join(tmpdir(), "gyeol-icons-svg-"));
  onTestFinished(() => rm(svgDir, { recursive: true, force: true }));
  await Promise.all(
    Object.entries(files).map(([file, content]) =>
      writeFile(join(svgDir, file), content),
    ),
  );
  return svgDir;
}
