import {
  diffFigmaTokens,
  TokenValidationError,
  type FigmaTokenDiff,
  parseFigmaTokens,
  type FigmaTokenFiles,
  type Violation,
} from "@gyeol-ui/tokens/figma";
import type { MainTokenFiles } from "../read-main-token-files.ts";

/** 내보낸 파일을 `main`과 비교한 미리보기. 바뀐 토큰이 있으면 동기화할 파일(`files`)을 함께 담는다 */
export type ExportPreview =
  | { status: "unchanged" }
  | { status: "changed"; files: FigmaTokenFiles; diff: FigmaTokenDiff }
  | { status: "main-unavailable"; reason: string };

/** 플러그인 화면의 상태. Variables를 읽고, 바꾸고, 검증하고, `main`과 비교하는 순서로 나아간다 */
export type ExportState =
  | { status: "reading" }
  | { status: "failed"; problems: readonly string[] }
  | { status: "invalid"; violations: readonly Violation[] }
  | { status: "comparing" }
  | ExportPreview;

/** 동기화를 막아야 하면 사용자에게 보여 줄 이유를, `main`과 다른 토큰이 있어 동기화할 수 있으면 `undefined`를 돌려준다 */
export const findSyncBlockReason = (state: ExportState): string | undefined =>
  state.status === "changed" ? undefined : SYNC_BLOCK_REASONS[state.status];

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

/** sRGB components(0–1)를 반올림해 대문자 `#RRGGBB`로 쓴다. 미리보기의 색 견본과 값 표시에 쓴다 */
export const toHex = (components: readonly number[]): string =>
  `#${components
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`;

const formatViolation = (violation: Violation | undefined): string =>
  violation === undefined
    ? ""
    : `${[violation.file, violation.path].filter(Boolean).join(" ")} [${violation.rule}] ${violation.detail}`;

/** 상태마다 동기화를 막는 이유. 상태를 더하면 여기서 타입 오류가 나서 이유를 빠뜨리지 않는다 */
const SYNC_BLOCK_REASONS: Record<
  Exclude<ExportState["status"], "changed">,
  string
> = {
  unchanged: "main과 다른 토큰이 없다.",
  invalid: "규칙 위반을 Figma에서 고친 뒤 다시 읽는다.",
  "main-unavailable": "main과 비교하지 못했다.",
  failed: "Variables를 내보낼 수 없다.",
  reading: "Variables를 읽는 중이다.",
  comparing: "main과 비교하는 중이다.",
};
