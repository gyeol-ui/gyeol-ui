import {
  diffFigmaIcons,
  formatViolation,
  safeParseFigmaIcons,
  type FigmaIconFiles,
} from "@gyeol-ui/figma-export";
import type { IconExportPreview } from "../@shared/type/icon-export-state.type.ts";
import type { MainFiles } from "../@shared/helper/read-main-files.ts";

/**
 * 내보낸 아이콘 SVG 묶음을 `main`의 아이콘 SVG와 Icon 단위로 비교한 미리보기를 만든다.
 * - 변경 여부는 `diffFigmaIcons`가 SVGO로 정리한 결과로 판단한다. 속성 순서나 float 오차만 다르면 변경이 아니다
 * - `main`을 읽지 못했거나 `main`의 SVG가 규칙을 어기면 비교하지 않고 이유를 담는다
 * - 내보낸 묶음은 먼저 검증을 통과한 것이어야 한다. 위반이 있으면 `IconValidationError`를 던진다
 */
export function toIconExportPreview({
  files,
  main,
}: {
  files: FigmaIconFiles;
  main: MainFiles;
}): IconExportPreview {
  if (!main.ok) return { status: "main-unavailable", reason: main.reason };
  const parsedMain = safeParseFigmaIcons(main.files);
  if (!parsedMain.ok) {
    const [first] = parsedMain.violations.map(formatViolation);
    return {
      status: "main-unavailable",
      reason: `main의 아이콘 SVG가 규칙을 ${parsedMain.violations.length}곳에서 어겨 비교할 수 없다. 첫 위반: ${first ?? ""}`,
    };
  }
  const diff = diffFigmaIcons({ before: main.files, after: files });
  const hasChange =
    diff.added.length + diff.removed.length + diff.changed.length > 0;
  return hasChange
    ? { status: "changed", files, diff }
    : { status: "unchanged" };
}
