import type { Decorator, Preview } from "@storybook/react-vite";
import "./preview.css";
// font.family.sans(Pretendard)를 불러온다. gyeol-ui는 글꼴 파일을 배포하지 않으므로 사용자처럼 pretendard 패키지에서 가져온다.
// 토큰의 글꼴 이름과 같은 'Pretendard'를 정의하는 static 판을 쓴다(variable 판은 'Pretendard Variable'이다)
import "pretendard/dist/web/static/pretendard-dynamic-subset.css";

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
  parameters: {
    // axe 위반이 있으면 스토리 테스트가 실패한다. 기본값 'todo'는 경고만 해서 회귀를 막지 못한다.
    // 규칙을 꺼야 하면 그 스토리의 parameters.a11y.config.rules에서 규칙 하나씩 이유와 함께 끈다
    a11y: { test: "error" },
  },
};

export default preview;
