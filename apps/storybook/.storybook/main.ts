import type { StorybookConfig } from "@storybook/react-vite";
import tailwindcss from "@tailwindcss/vite";
import remarkGfm from "remark-gfm";

const config: StorybookConfig = {
  // 앱 안의 토큰 스토리와, 모든 패키지의 컴포넌트 스토리와 컴포넌트 문서(<컴포넌트>.mdx)를 모은다
  stories: [
    "../src/**/*.stories.tsx",
    "../../../packages/*/src/**/*.mdx",
    "../../../packages/*/src/**/*.stories.tsx",
  ],
  // addon-docs는 MDX를 읽는다. 없으면 MDX를 JS로 읽어 빌드가 실패한다. autodocs는 켜지 않는다(tags에 'autodocs'를 두지 않는다).
  // addon-vitest는 모든 스토리를 chromium에서 그리고, addon-a11y는 그 렌더링에 axe를 돌린다
  // MDX는 표(GFM)를 기본으로 읽지 않아, remark-gfm이 없으면 표가 `|`가 섞인 문단으로 보인다
  addons: [
    {
      name: "@storybook/addon-docs",
      options: {
        mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } },
      },
    },
    "@storybook/addon-a11y",
    "@storybook/addon-vitest",
  ],
  framework: "@storybook/react-vite",
  // viteFinal은 Storybook이 만든 Vite 설정을 마지막에 받아 고치는 자리다(이 앱에는 vite.config.ts가 없다).
  // plugins는 Vite가 파일을 변환할 때 끼어드는 확장 목록이고, tailwindcss()는 CSS를 컴파일하며 소스에 쓰인 클래스를 CSS 규칙으로 만든다.
  // gyeol-ui는 컴포넌트 CSS를 미리 만들어 두지 않고 사용하는 쪽의 Tailwind가 생성하므로(ADR-0010), Storybook도 사용자 앱처럼 이 플러그인을 더한다
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: [...(viteConfig.plugins ?? []), tailwindcss()],
  }),
};

export default config;
