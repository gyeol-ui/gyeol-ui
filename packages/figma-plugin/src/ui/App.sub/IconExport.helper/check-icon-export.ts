import {
  safeParseFigmaIcons,
  type FigmaIconFiles,
  type Violation,
} from "@gyeol-ui/figma-export";
import type { ExportedIcon } from "../../../@shared/exported-icon.type.ts";
import type { IconExportState } from "../@shared/type/icon-export-state.type.ts";

/**
 * Icons 페이지에서 내보낸 Icon 목록을 아이콘 SVG 묶음(`<컴포넌트 이름>.svg` → SVG)으로 바꾸고 `@gyeol-ui/figma-export`의 규칙으로 검증한다.
 * 통과해야 `main`과 비교한다.
 * - 컴포넌트가 하나도 없으면 내보낼 수 없다. 빈 묶음은 workflow도 거절한다
 * - 이름이 같은 컴포넌트가 여럿이면 묶음에서 하나로 덮이므로, 묶음을 검증하기 전에 `icon-name-unique` 위반으로 잡는다
 * - 위반은 파일 이름 순이다
 */
export function checkIconExport(
  icons: readonly ExportedIcon[],
):
  | { status: "valid"; files: FigmaIconFiles }
  | Extract<IconExportState, { status: "invalid" | "failed" }> {
  if (icons.length === 0) {
    return {
      status: "failed",
      problems: [
        "Icons 페이지에 컴포넌트가 없다. 아이콘은 Icons 페이지에 컴포넌트로 둔다.",
      ],
    };
  }
  const files = Object.fromEntries(
    icons.map(({ name, svg }) => [`${name}.svg`, svg]),
  );
  const parsed = safeParseFigmaIcons(files);
  const violations = [
    ...checkDuplicateNames(icons),
    ...(parsed.ok ? [] : parsed.violations),
  ].toSorted((a, b) => compareText({ a: a.file, b: b.file }));
  if (violations.length > 0) return { status: "invalid", violations };
  return { status: "valid", files };
}

/** 이름이 같은 컴포넌트가 둘 이상인 이름마다 위반 하나를 돌려준다 */
function checkDuplicateNames(icons: readonly ExportedIcon[]): Violation[] {
  const counts = new Map<string, number>();
  for (const { name } of icons) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts]
    .filter(([, count]) => count > 1)
    .map(([name, count]) => ({
      file: `${name}.svg`,
      path: "",
      rule: "icon-name-unique",
      detail: `Icons 페이지에 이름이 ${name}인 컴포넌트가 ${count}개 있다`,
    }));
}

/** locale에 상관없이 UTF-16 코드 순서로 비교한다. `safeParseFigmaIcons`의 위반 순서와 같다 */
const compareText = ({ a, b }: { a: string; b: string }): number =>
  a < b ? -1 : a > b ? 1 : 0;
