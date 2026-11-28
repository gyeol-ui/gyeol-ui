import type { Decorator, Preview } from "@storybook/react-vite";
import "@gyeol-ui/tokens/tokens.css";

/**
 * 툴바에서 고른 Color Scheme을 preview iframe의 `<html>`에 적용한다.
 *
 * `system`이면 `data-color-scheme`을 지워 OS의 `prefers-color-scheme`을 따르게 하고,
 * `light`/`dark`면 그 값을 설정한다. 렌더할 때마다 다시 적용해도 결과가 같다.
 */
const withColorScheme: Decorator = (Story, context) => {
  const colorScheme = context.globals["colorScheme"];
  const html = document.documentElement;
  if (colorScheme === "light" || colorScheme === "dark") {
    html.setAttribute("data-color-scheme", colorScheme);
  } else {
    html.removeAttribute("data-color-scheme");
  }
  return Story();
};

const preview: Preview = {
  // addon-themes의 withThemeByDataAttribute는 속성을 지우는 선택지가 없어 직접 만든다
  globalTypes: {
    colorScheme: {
      description: "Color Scheme",
      toolbar: {
        title: "Color Scheme",
        icon: "contrast",
        items: [
          { value: "system", title: "system", icon: "browser" },
          { value: "light", title: "light", icon: "sun" },
          { value: "dark", title: "dark", icon: "moon" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { colorScheme: "system" },
  decorators: [withColorScheme],
};

export default preview;
