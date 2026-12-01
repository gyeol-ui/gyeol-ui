import { GENERATED_HEADER } from "./@shared/generated-header.ts";

/**
 * 패키지 진입점 소스를 쓴다. `createIcon`, `IconProps`와 모든 Icon을 named export한다. Icon이 없으면 `createIcon`과 `IconProps`만 내보낸다.
 * @example
 * formatIndexModule({
 *   icons: [{ iconName: "chevron-down", componentName: "ChevronDownIcon" }],
 *   createIconPath: "../create-icon.ts",
 * })
 * // 'export { createIcon, type IconProps } from "../create-icon.ts";\nexport { ChevronDownIcon } from "./icons/chevron-down.ts";\n'
 */
export function formatIndexModule({
  icons,
  createIconPath,
}: {
  icons: readonly { iconName: string; componentName: string }[];
  /** 진입점에서 `create-icon.ts`로 가는 상대 경로 */
  createIconPath: string;
}): string {
  return [
    GENERATED_HEADER,
    `export { createIcon, type IconProps } from ${JSON.stringify(createIconPath)};`,
    ...icons.map(
      ({ iconName, componentName }) =>
        `export { ${componentName} } from "./icons/${iconName}.ts";`,
    ),
    "",
  ].join("\n");
}
