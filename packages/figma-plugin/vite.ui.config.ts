import { defineConfig, type UserConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// 플러그인 iframe의 UI를 JS와 CSS까지 담은 HTML 파일 하나(dist/ui.html)로 묶는다. Figma는 manifest의 ui에 파일 하나만 받는다
const config: UserConfig = defineConfig({
  root: "src/ui",
  plugins: [viteSingleFile()],
  build: {
    outDir: "../../dist",
    // main 빌드가 먼저 만든 dist/main.js를 지우지 않는다
    emptyOutDir: false,
    rollupOptions: { input: "src/ui/ui.html" },
  },
});

export default config;
