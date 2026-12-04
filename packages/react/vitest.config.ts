import { playwright } from "@vitest/browser-playwright";
import { defineConfig, type ViteUserConfig } from "vitest/config";

// 순수 함수(*.test.ts)는 node에서 빠르게 돌리고, 컴포넌트(*.test.tsx)는 focus와 pointer를 실제로 보려고 chromium에서 돌린다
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
        // 사전 번들 캐시가 있는 상태에서 새 의존성(예: 처음 쓰는 Base UI subpath)을 실행 중에 발견하면, Vite가 다시 번들하면서
        // React가 두 벌 로드되어 hook 호출이 깨진다. 컴포넌트가 쓸 의존성을 모두 미리 번들한다
        optimizeDeps: {
          include: [
            "react",
            "react-dom",
            "react/jsx-dev-runtime",
            "@testing-library/react",
            "@testing-library/user-event",
            "@base-ui/react/*",
            "@gyeol-ui/icons/*",
            "class-variance-authority",
            "clsx",
            "tailwind-merge",
          ],
        },
        test: {
          name: "chromium",
          include: ["src/**/*.test.tsx"],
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
