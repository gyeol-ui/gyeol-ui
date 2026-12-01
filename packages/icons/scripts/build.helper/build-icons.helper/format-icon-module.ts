import { GENERATED_HEADER } from "./@shared/generated-header.ts";
import type { IconData } from "./to-icon-data.ts";

/**
 * Icon 하나의 모듈 소스를 쓴다. 모듈은 모양 데이터를 `createIcon`에 넘기기만 한다.
 * `createIcon` 호출에 `@__PURE__` 주석을 붙여, 번들러가 쓰지 않는 Icon을 `sideEffects` 설정과 상관없이 지울 수 있게 한다.
 * @example
 * formatIconModule({
 *   componentName: "ChevronDownIcon",
 *   data: { attributes: { fill: "none" }, children: [["path", { d: "m6 9 6 6 6-6" }]] },
 *   createIconPath: "../../create-icon.ts",
 * })
 * // 'import { createIcon, type IconComponent } from "../../create-icon.ts";\n\nexport const ChevronDownIcon: IconComponent = (PURE 주석) createIcon({ … });\n'
 */
export function formatIconModule({
  componentName,
  data,
  createIconPath,
}: {
  componentName: string;
  data: IconData;
  /** 이 모듈에서 `create-icon.ts`로 가는 상대 경로 */
  createIconPath: string;
}): string {
  return [
    GENERATED_HEADER,
    `import { createIcon, type IconComponent } from ${JSON.stringify(createIconPath)};`,
    "",
    `export const ${componentName}: IconComponent = /* @__PURE__ */ createIcon({`,
    `  name: ${JSON.stringify(componentName)},`,
    `  attributes: ${JSON.stringify(data.attributes)},`,
    `  children: ${JSON.stringify(data.children)},`,
    "});",
    "",
  ].join("\n");
}
