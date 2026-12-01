import type {
  FigmaIconDiff,
  FigmaIconFiles,
  Violation,
} from "@gyeol-ui/figma-export";

/** 내보낸 Icon을 `main`과 비교한 미리보기. 바뀐 Icon이 있으면 동기화할 파일(`files`)을 함께 담는다 */
export type IconExportPreview =
  | { status: "unchanged" }
  | { status: "changed"; files: FigmaIconFiles; diff: FigmaIconDiff }
  | { status: "main-unavailable"; reason: string };

/** 아이콘 내보내기 화면의 상태. Icons 페이지를 읽고, 검증하고, `main`과 비교하는 순서로 나아간다 */
export type IconExportState =
  | { status: "reading" }
  | { status: "failed"; problems: readonly string[] }
  | { status: "invalid"; violations: readonly Violation[] }
  | { status: "comparing" }
  | IconExportPreview;
