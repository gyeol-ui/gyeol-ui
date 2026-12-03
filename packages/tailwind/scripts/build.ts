// `pnpm build`의 첫 단계다. `@gyeol-ui/tokens`의 공개 토큰 목록으로 Tailwind 테마(dist/theme.css)와
// `tailwind-merge` 설정 모듈(dist/tailwind-merge.js, .d.ts)을 만든다. 둘은 같은 토큰 → 클래스 매핑을 쓴다.
// `@gyeol-ui/tokens`가 먼저 빌드되어 있어야 한다. turbo의 `^build`가 순서를 보장한다.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { formatTailwindMergeModule } from "./build.helper/format-tailwind-merge-module.ts";
import { formatTheme } from "./build.helper/format-theme.ts";
import { readPublicTokens } from "./build.helper/read-public-tokens.ts";
import { toTailwindMergeConfig } from "./build.helper/to-tailwind-merge-config.ts";

const distDir = fileURLToPath(new URL("../dist", import.meta.url));

const tokens = await readPublicTokens();
const theme = formatTheme(tokens);
const tailwindMerge = formatTailwindMergeModule(toTailwindMergeConfig(tokens));

// 지난 결과가 남지 않도록 dist/를 비우고 다시 쓴다
await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });
await writeFile(join(distDir, "theme.css"), theme);
await writeFile(join(distDir, "tailwind-merge.js"), tailwindMerge.js);
await writeFile(join(distDir, "tailwind-merge.d.ts"), tailwindMerge.dts);
