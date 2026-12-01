import {
  diffFigmaTokens,
  formatViolation,
  safeParseFigmaTokens,
  type FigmaTokenFiles,
  type TokenCollections,
} from "@gyeol-ui/figma-export";
import type { ExportPreview } from "../@shared/export-state.type.ts";
import type { MainTokenFiles } from "./read-main-token-files.ts";

/**
 * 내보낸 파일을 `main`의 파일과 토큰 단위로 비교한 미리보기를 만든다.
 * - `main`을 읽지 못했거나 `main`의 파일이 규칙을 어기면 비교하지 않고 이유를 담는다
 * - 내보낸 파일은 검증을 통과한 것이어야 한다. `collections`는 `files`를 `safeParseFigmaTokens`로 검사해 얻은 것이다
 */
export function toExportPreview({
  files,
  collections,
  main,
}: {
  files: FigmaTokenFiles;
  collections: TokenCollections;
  main: MainTokenFiles;
}): ExportPreview {
  if (!main.ok) return { status: "main-unavailable", reason: main.reason };
  const parsedMain = safeParseFigmaTokens(main.files);
  if (!parsedMain.ok) {
    const [first] = parsedMain.violations.map(formatViolation);
    return {
      status: "main-unavailable",
      reason: `main의 토큰 파일이 규칙을 ${parsedMain.violations.length}곳에서 어겨 비교할 수 없다. 첫 위반: ${first ?? ""}`,
    };
  }
  const diff = diffFigmaTokens({
    before: parsedMain.collections,
    after: collections,
  });
  const hasChange =
    diff.added.length + diff.removed.length + diff.changed.length > 0;
  return hasChange
    ? { status: "changed", files, diff }
    : { status: "unchanged" };
}
