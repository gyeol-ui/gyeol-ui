import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, type ViteUserConfig } from "vitest/config";

// 순수 함수(*.test.ts)는 node에서 돌리고, 모든 스토리는 chromium에서 그려 axe를 돌린다(preview.ts의 a11y.test: 'error')
const config: ViteUserConfig = defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: ["src/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        // .storybook/main.ts의 stories와 viteFinal(Tailwind)을 그대로 쓴다. configDir 기본값 .storybook은 이 앱 폴더 기준이다
        plugins: [storybookTest()],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});

export default config;
