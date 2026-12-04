// url=https://www.figma.com/design/dXV2PHLnvNOd0h2pJwh2Db/gyeol-ui?node-id=94-462
import figma from "figma";

// 예시를 만드는 규칙은 docs/architecture.md "Code Connect"를 따른다.
// interaction은 Figma 전용 VARIANT라 읽지 않는다.
const button = figma.selectedInstance;

// 기본값(cva의 defaultVariants)은 undefined로 매핑해 예시에서 뺀다
const variant = button.getEnum("variant", {
  primary: undefined,
  secondary: "secondary",
  ghost: "ghost",
});
const size = button.getEnum("size", {
  sm: "sm",
  md: undefined,
  lg: "lg",
});
// 값이 true/false인 VARIANT다. true이면 prop 이름만 쓰고 false이면 뺀다
const disabled = button.getEnum("disabled", { true: true, false: undefined });
const loading = button.getEnum("loading", { true: true, false: undefined });

const label = button.getString("label");
// 켜진 Icon만 그 Icon의 Code Connect 예시를 끼워 넣는다. import는 Code Connect가 위로 모은다
const startIcon = button.getBoolean("showStartIcon")
  ? button.getInstanceSwap("startIcon")?.executeTemplate().example
  : undefined;
const endIcon = button.getBoolean("showEndIcon")
  ? button.getInstanceSwap("endIcon")?.executeTemplate().example
  : undefined;

const { renderProp } = figma.helpers.react;

export default {
  example: figma.tsx`<Button${renderProp("variant", variant)}${renderProp("size", size)}${renderProp("disabled", disabled)}${renderProp("loading", loading)}>${startIcon}${label}${endIcon}</Button>`,
  imports: ['import { Button } from "@gyeol-ui/react/button"'],
  id: "Button",
  metadata: { nestable: true },
};
