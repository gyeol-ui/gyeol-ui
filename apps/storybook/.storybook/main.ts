import type { StorybookConfig } from "@storybook/react-vite";
import tailwindcss from "@tailwindcss/vite";

const config: StorybookConfig = {
  // 앱 안의 토큰 스토리와, 모든 패키지의 컴포넌트 스토리와 컴포넌트 문서(<컴포넌트>.mdx)를 모은다
  stories: [
    "../src/**/*.stories.tsx",
    "../../../packages/*/src/**/*.mdx",
    "../../../packages/*/src/**/*.stories.tsx",
  ],
  // addon-vitest는 모든 스토리를 chromium에서 그리고, addon-a11y는 그 렌더링에 axe를 돌린다
  addons: ["@storybook/addon-a11y", "@storybook/addon-vitest"],
  framework: "@storybook/react-vite",
  // preview.css의 컴포넌트 클래스를 생성한다
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: [...(viteConfig.plugins ?? []), tailwindcss()],
  }),
};

export default config;
