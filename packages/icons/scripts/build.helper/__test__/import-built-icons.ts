import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { onTestFinished } from "vitest";
import type { IconComponent } from "../../../src/create-icon.ts";
import { buildIcons } from "../build-icons.ts";

/**
 * SVG 폴더를 패키지의 `node_modules/.cache/` 아래 임시 폴더로 빌드하고, 생성된 진입점(`index.ts`)의 export를 돌려준다. 임시 폴더는 테스트가 끝나면 지운다.
 * @example
 * await importBuiltIcons("packages/icons/fixtures")
 * // { createIcon: [Function], ChevronDownIcon: { $$typeof: …, displayName: "ChevronDownIcon" }, … }
 */
export async function importBuiltIcons(
  svgDir: string,
): Promise<Readonly<Record<string, unknown>>> {
  // jsdom 환경의 Vitest는 워크스페이스 밖(os.tmpdir() 등)의 모듈을 import하지 못해 패키지 안에 만든다
  await mkdir(TEMP_PARENT_DIR, { recursive: true });
  const outDir = await mkdtemp(join(TEMP_PARENT_DIR, "build-"));
  onTestFinished(() => rm(outDir, { recursive: true, force: true }));
  await buildIcons({ svgDir, outDir });
  return import(join(outDir, "index.ts"));
}

/**
 * {@link importBuiltIcons}로 빌드하고, 이름이 `name`인 Icon 컴포넌트(React)를 돌려준다. 없으면 던진다.
 * @example
 * await importBuiltIcon({ svgDir: "packages/icons/fixtures", name: "ChevronDownIcon" })
 * // { $$typeof: Symbol(react.forward_ref), displayName: "ChevronDownIcon", render: [Function] }
 */
export async function importBuiltIcon({
  svgDir,
  name,
}: {
  svgDir: string;
  name: string;
}): Promise<IconComponent> {
  const icons = await importBuiltIcons(svgDir);
  const icon = icons[name];
  if (!isIconComponent(icon)) throw new Error(`${name}을 만들지 않았다`);
  return icon;
}

/** `forwardRef`로 만든 컴포넌트는 `render` 함수를 가진 객체다 */
function isIconComponent(value: unknown): value is IconComponent {
  return typeof value === "object" && value !== null && "render" in value;
}

const TEMP_PARENT_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../node_modules/.cache/gyeol-icons-test",
);
