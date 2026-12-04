import { checkIconName } from "./check-icon-name.ts";
import { checkIconNameUnique } from "./check-icon-name-unique.ts";
import { compareText } from "./compare-text.ts";
import type { IconViolation } from "./violation.ts";

/**
 * Icon 파일 이름들의 이름 규칙(kebab-case.svg, React 컴포넌트 이름이 겹치지 않음)을 검사하고, 위반을 파일 이름 순으로 돌려준다.
 * 이름 규칙을 어긴 파일은 겹침 검사에서 뺀다.
 */
export function checkIconNames(files: readonly string[]): IconViolation[] {
  const nameViolations = files.flatMap((file) => checkIconName(file));
  return [
    ...nameViolations,
    ...checkIconNameUnique(
      files.filter((file) => !nameViolations.some((v) => v.file === file)),
    ),
  ].toSorted((a, b) => compareText({ a: a.file, b: b.file }));
}
