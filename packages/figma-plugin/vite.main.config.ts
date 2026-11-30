import { defineConfig, type UserConfig } from "vite";

// Figma 샌드박스에서 도는 main을 IIFE 파일 하나(dist/main.js)로 묶는다. 먼저 빌드하므로 dist/를 비운다
const config: UserConfig = defineConfig({
  build: {
    lib: {
      entry: "src/main.ts",
      formats: ["iife"],
      name: "main",
      fileName: () => "main.js",
    },
    outDir: "dist",
    emptyOutDir: true,
    // Figma 샌드박스가 지원하는 문법으로 낮춘다
    target: "es2017",
  },
});

export default config;
