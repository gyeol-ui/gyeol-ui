import type {
  FigmaTokenDiff,
  FigmaTokenFiles,
  TokenViolation,
} from "@gyeol-ui/figma-export";

/** 내보낸 파일을 `main`과 비교한 미리보기. 바뀐 토큰이 있으면 동기화할 파일(`files`)을 함께 담는다 */
export type TokenExportPreview =
  | { status: "unchanged" }
  | { status: "changed"; files: FigmaTokenFiles; diff: FigmaTokenDiff }
  | { status: "main-unavailable"; reason: string };

/** 플러그인 화면의 상태. Variables와 Style을 읽고, 바꾸고, 검증하고, `main`과 비교하는 순서로 나아간다. `main`은 PAT로 읽으므로 PAT가 없으면 `needs-pat`에서 멈춘다 */
export type TokenExportState =
  | { status: "reading" }
  | { status: "failed"; problems: readonly string[] }
  | { status: "invalid"; violations: readonly TokenViolation[] }
  | { status: "needs-pat" }
  | { status: "comparing" }
  | TokenExportPreview;
