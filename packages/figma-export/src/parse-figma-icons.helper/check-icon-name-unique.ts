import type { Violation } from "../@shared/violation.ts";
import { toIconName } from "./to-icon-name.ts";

/**
 * 파일 이름에서 만든 React 컴포넌트 이름(`chevron-down.svg` → `ChevronDownIcon`)이 서로 겹치지 않는다.
 * kebab-case 이름이 달라도 숫자 앞의 `-` 유무만 다르면(`arrow-2`, `arrow2`) 같은 이름이 된다.
 * 겹치는 파일마다 위반 하나를 돌려준다. `files`는 이름 규칙을 통과한 파일만 받는다.
 */
export function checkIconNameUnique(files: readonly string[]): Violation[] {
  const filesByComponent = new Map<string, string[]>();
  for (const file of files) {
    const component = toIconComponentName(file);
    filesByComponent.set(component, [
      ...(filesByComponent.get(component) ?? []),
      file,
    ]);
  }
  return [...filesByComponent].flatMap(([component, group]) =>
    group.length < 2
      ? []
      : group.map((file) => ({
          file,
          path: "",
          rule: "icon-name-unique" as const,
          detail: `React 컴포넌트 이름 ${component}이 ${group.join(", ")}에서 겹친다`,
        })),
  );
}

/** Icon 파일 이름을 React 컴포넌트 이름으로 바꾼다. 예: `chevron-down.svg` → `ChevronDownIcon` */
export const toIconComponentName = (file: string): string =>
  `${toIconName(file)
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")}Icon`;
