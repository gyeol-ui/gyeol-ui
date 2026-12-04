import { defineConfig, type UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  // 진입점은 dist/index.js와 컴포넌트 subpath(dist/<컴포넌트>/index.js)다. 컴포넌트를 만들 때 하나씩 더한다
  entry: {
    index: "src/index.ts",
    "button/index": "src/button/index.ts",
  },
  // 모듈 하나가 파일 하나가 되게 한다. Part 파일마다 둔 'use client'가 파일 단위로 남게 하려는 것이다
  unbundle: true,
  format: "esm",
  platform: "neutral",
  dts: true,
  publint: true,
  // Part 파일의 'use client'마다 "may not be preserved when bundling" 경고가 난다. unbundle이라 표시는 결과 파일에 그대로 남으므로 이 경고만 끈다
  checks: { moduleLevelDirective: false },
});

export default config;
