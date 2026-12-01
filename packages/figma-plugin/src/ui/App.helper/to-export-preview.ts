import {
  diffFigmaTokens,
  parseFigmaTokens,
  TokenValidationError,
  type FigmaTokenFiles,
  type Violation,
} from "@gyeol-ui/figma-export";
import type { ExportPreview } from "../@shared/export-state.type.ts";
import type { MainTokenFiles } from "./read-main-token-files.ts";

/**
 * 내보낸 파일을 `main`의 파일과 토큰 단위로 비교한 미리보기를 만든다.
 * - `main`을 읽지 못했거나 `main`의 파일이 규칙을 어기면 비교하지 않고 이유를 담는다
 * - 내보낸 파일은 먼저 검증을 통과한 것이어야 한다. 위반이 있으면 `TokenValidationError`를 던진다
 */
export function toExportPreview({
  files,
  main,
}: {
  files: FigmaTokenFiles;
  main: MainTokenFiles;
}): ExportPreview {
  if (!main.ok) return { status: "main-unavailable", reason: main.reason };
  try {
    parseFigmaTokens(main.files);
  } catch (error) {
    if (!(error instanceof TokenValidationError)) throw error;
    const [first] = error.violations;
    return {
      status: "main-unavailable",
      reason: `main의 토큰 파일이 규칙을 ${error.violations.length}곳에서 어겨 비교할 수 없다. 첫 위반: ${formatViolation(first)}`,
    };
  }
  const diff = diffFigmaTokens({ before: main.files, after: files });
  const hasChange =
    diff.added.length + diff.removed.length + diff.changed.length > 0;
  return hasChange
    ? { status: "changed", files, diff }
    : { status: "unchanged" };
}

const formatViolation = (violation: Violation | undefined): string =>
  violation === undefined
    ? ""
    : `${[violation.file, violation.path].filter(Boolean).join(" ")} [${violation.rule}] ${violation.detail}`;
