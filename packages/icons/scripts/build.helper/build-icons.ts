import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFigmaIcons } from "@gyeol-ui/figma-export";
import { formatIconModule } from "./build-icons.helper/format-icon-module.ts";
import { formatIndexModule } from "./build-icons.helper/format-index-module.ts";
import { toComponentName } from "./build-icons.helper/to-component-name.ts";
import { toIconData } from "./build-icons.helper/to-icon-data.ts";

/**
 * 원본 SVG 폴더에서 Icon마다 모듈을 만들어 `outDir`에 쓴다. tsdown이 이 결과를 빌드한다.
 * 1. `@gyeol-ui/figma-export`의 검사 함수로 원본 SVG를 검증한다. 위반이 있으면 `IconValidationError`를 던지고 아무것도 쓰지 않는다
 * 2. SVGO 4로 정리하고 색을 `currentColor`로 바꾼다
 * 3. `outDir`을 비우고 `icons/<Icon 이름>.ts`와 진입점 `index.ts`를 쓴다
 */
export async function buildIcons({
  svgDir,
  outDir,
}: {
  /** 원본 SVG 폴더. 예: `packages/icons/svg/` */
  svgDir: string;
  /** 생성한 모듈을 쓸 폴더. 지난 결과는 지운다 */
  outDir: string;
}): Promise<void> {
  const icons = parseFigmaIcons(await readSvgFiles(svgDir)).map(
    ({ name, svg }) => ({
      iconName: name,
      componentName: toComponentName(name),
      data: toIconData(svg),
    }),
  );
  const iconsDir = join(outDir, "icons");
  await rm(outDir, { recursive: true, force: true });
  await mkdir(iconsDir, { recursive: true });
  await Promise.all(
    icons.map(({ iconName, componentName, data }) =>
      writeFile(
        join(iconsDir, `${iconName}.ts`),
        formatIconModule({
          componentName,
          data,
          createIconPath: toImportPath({
            from: iconsDir,
            to: CREATE_ICON_PATH,
          }),
        }),
      ),
    ),
  );
  await writeFile(
    join(outDir, "index.ts"),
    formatIndexModule({
      icons,
      createIconPath: toImportPath({ from: outDir, to: CREATE_ICON_PATH }),
    }),
  );
}

/** 폴더 아래 모든 파일을 "폴더 기준 경로 → 내용" 묶음으로 읽는다. 하위 폴더의 파일도 읽어 검사가 이름 위반으로 잡게 한다 */
async function readSvgFiles(svgDir: string): Promise<Record<string, string>> {
  const entries = await readdir(svgDir, {
    recursive: true,
    withFileTypes: true,
  });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      toPosixRelativePath({
        from: svgDir,
        to: join(entry.parentPath, entry.name),
      }),
    );
  return Object.fromEntries(
    await Promise.all(
      files.map(async (file) => [
        file,
        await readFile(join(svgDir, file), "utf8"),
      ]),
    ),
  );
}

/** `from` 폴더의 모듈에서 `to` 파일을 import할 상대 경로. 예: `../../create-icon.ts` */
function toImportPath({ from, to }: { from: string; to: string }): string {
  const path = toPosixRelativePath({ from, to });
  return path.startsWith(".") ? path : `./${path}`;
}

/** `from`에서 `to`로 가는 상대 경로를 OS와 상관없이 `/`로 쓴다 */
const toPosixRelativePath = ({
  from,
  to,
}: {
  from: string;
  to: string;
}): string => relative(from, to).split(sep).join("/");

// jsdom 테스트 환경은 전역 URL을 바꿔 fileURLToPath(new URL(…))가 실패하므로 문자열 경로로 만든다
const CREATE_ICON_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../src/create-icon.ts",
);
