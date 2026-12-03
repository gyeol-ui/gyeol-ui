import type { StorybookConfig } from "@storybook/react-vite";
import tailwindcss from "@tailwindcss/vite";

const config: StorybookConfig = {
  // 앱 안의 토큰 스토리와, 모든 패키지의 컴포넌트 스토리와 컴포넌트 문서(<컴포넌트>.mdx)를 모은다
  stories: [
    "../src/**/*.stories.tsx",
    "../../../packages/*/src/**/*.mdx",
    "../../../packages/*/src/**/*.stories.tsx",
  ],
  // addon-docs는 MDX를 읽는다. 없으면 MDX를 JS로 읽어 빌드가 실패한다. autodocs는 켜지 않는다(tags에 'autodocs'를 두지 않는다).
  // addon-vitest는 모든 스토리를 chromium에서 그리고, addon-a11y는 그 렌더링에 axe를 돌린다
  addons: [
    "@storybook/addon-docs",
    "@storybook/addon-a11y",
    "@storybook/addon-vitest",
  ],
  framework: "@storybook/react-vite",
  // 컴포넌트 클래스는 사용자처럼 Tailwind가 생성한다(ADR-0010)
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: [...(viteConfig.plugins ?? []), tailwindcss()],
  }),
};

export default config;
