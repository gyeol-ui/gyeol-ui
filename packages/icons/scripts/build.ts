import { fileURLToPath } from "node:url";
import { buildIcons } from "./build.helper/build-icons.ts";

// 원본 SVG를 검증하고 src/generated/에 Icon마다 모듈을 만든다. tsdown이 이 결과를 dist/로 빌드한다
await buildIcons({
  svgDir: fileURLToPath(new URL("../svg", import.meta.url)),
  outDir: fileURLToPath(new URL("../src/generated", import.meta.url)),
});
