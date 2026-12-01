import { defineConfig, type UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  // Figma 기본 export를 읽고 검사하는 순수 함수. dist/index.js로 나온다
  entry: { index: "src/index.ts" },
  format: "esm",
  // 플러그인(브라우저)과 tokens 빌드(Node)에서 함께 쓴다
  platform: "neutral",
  dts: true,
});

export default config;
