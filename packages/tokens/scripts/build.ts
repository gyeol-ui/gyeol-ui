import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildTokens } from "./build.helper/build-tokens.ts";

const tokensDir = fileURLToPath(new URL("../tokens", import.meta.url));
const generatedDir = fileURLToPath(new URL("../generated", import.meta.url));

const { css, ts, json } = await buildTokens(tokensDir);

// 지난 결과가 남지 않도록 생성 폴더를 비우고 다시 쓴다
await rm(generatedDir, { recursive: true, force: true });
await mkdir(generatedDir, { recursive: true });
await writeFile(join(generatedDir, "tokens.css"), css);
await writeFile(join(generatedDir, "index.ts"), ts);
await writeFile(join(generatedDir, "tokens.json"), json);
