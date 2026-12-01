import { readdirSync } from "node:fs";
import { defineConfig, type UserConfig } from "tsdown";

// scripts/build.ts가 src/generated/icons/에 Icon마다 만든 모듈. Icon이 없으면 비어 있다
const iconNames = readdirSync(new URL("src/generated/icons/", import.meta.url))
  .filter((file) => file.endsWith(".ts"))
  .map((file) => file.replace(/\.ts$/, ""));

const config: UserConfig = defineConfig({
  // 진입점은 dist/index.js, Icon 하나는 dist/icons/<Icon 이름>.js로 나온다(exports의 "./*")
  entry: {
    index: "src/generated/index.ts",
    ...Object.fromEntries(
      iconNames.map((name) => [
        `icons/${name}`,
        `src/generated/icons/${name}.ts`,
      ]),
    ),
  },
  // 모듈 하나가 파일 하나가 되게 한다. 진입점이 Icon을 다시 묶지 않아 Icon 하나만 import해도 그 파일과 createIcon만 읽는다
  unbundle: true,
  format: "esm",
  platform: "neutral",
  dts: true,
  publint: true,
});

export default config;
