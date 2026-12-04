// Icon마다의 노드 URL과 값(figma.batch)은 batch JSON(icons.figma.batch.json)에서 온다.
// batch JSON은 커밋하지 않는다. figma-code-connect workflow가 publish 전에 Figma REST로 만든다(docs/architecture.md "Code Connect")
import figma from "figma";

/** Icon 컴포넌트(React)의 이름. 예: `ChevronDownIcon` */
const component: string = figma.batch.component;
/** Icon 하나의 subpath. 예: `@gyeol-ui/icons/chevron-down` */
const importPath: string = figma.batch.importPath;

// Figma의 Icon에는 property가 없어 size, label, className은 적지 않는다.
// Button 안에서는 Button이 Icon 크기를 정하고, Icon은 label이 없으면 장식용(aria-hidden)이라 그대로 맞다
export default {
  example: figma.tsx`<${component} />`,
  imports: [`import { ${component} } from "${importPath}"`],
  id: component,
  metadata: { nestable: true },
};
