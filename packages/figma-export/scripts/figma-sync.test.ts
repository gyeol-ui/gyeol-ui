import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it, onTestFinished } from "vitest";
import { encodeFileBundle, FIGMA_TOKEN_FILES } from "../src/index.ts";
import { editTokenFile } from "../__test__/edit-token-file.ts";
import { readFigmaExportFixture } from "../__test__/figma-export-fixture.ts";

const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));

describe("figma-sync.ts", () => {
  it("의존성을 설치하지 않은 저장소에서 Node로 바로 돌아 토큰 파일과 PR 본문을 쓴다", async () => {
    // given: workflow처럼 node_modules가 없는 저장소. figma-export의 src, scripts와 main의 토큰 파일만 있다
    const repo = await mkdtemp(join(tmpdir(), "gyeol-figma-sync-"));
    onTestFinished(() => rm(repo, { recursive: true, force: true }));
    const packageDir = join(repo, "packages", "figma-export");
    for (const entry of ["package.json", "src", "scripts"]) {
      await cp(join(PACKAGE_DIR, entry), join(packageDir, entry), {
        recursive: true,
      });
    }
    const base = await readFigmaExportFixture();
    const tokensDir = join(repo, "packages", "tokens", "tokens");
    for (const [path, content] of Object.entries(base)) {
      await mkdir(dirname(join(tokensDir, path)), { recursive: true });
      await writeFile(join(tokensDir, path), content);
    }
    // Figma에서 color.blue.600을 바꿨다
    const files = editTokenFile({
      files: base,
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
    const bodyFile = join(repo, "pr-body.md");

    // when
    await promisify(execFile)(
      process.execPath,
      [join(packageDir, "scripts", "figma-sync.ts")],
      {
        cwd: repo,
        env: {
          PATH: process.env.PATH,
          FIGMA_SYNC_TOKENS: await encodeFileBundle(files),
          FIGMA_SYNC_TITLE: "feat(tokens): Figma 토큰을 동기화한다",
          FIGMA_SYNC_BODY_FILE: bodyFile,
        },
      },
    );

    // then
    expect(
      await readFile(join(tokensDir, FIGMA_TOKEN_FILES.primitive), "utf8"),
    ).toBe(files[FIGMA_TOKEN_FILES.primitive]);
    expect(await readFile(bodyFile, "utf8")).toContain("`color.blue.600`");
  });
});
