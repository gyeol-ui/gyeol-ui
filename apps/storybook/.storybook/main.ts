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
  // gyeol-ui는 컴포넌트 CSS를 미리 만들어 두지 않고, 사용하는 쪽의 Tailwind가 클래스를 생성한다(ADR-0010).
  // Storybook도 사용자 앱처럼 Tailwind Vite 플러그인을 더해, preview.css를 컴파일할 때 컴포넌트에 쓰인 클래스가 CSS로 생성되게 한다
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: [...(viteConfig.plugins ?? []), tailwindcss()],
  }),
};

export default config;
