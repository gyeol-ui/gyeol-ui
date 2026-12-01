import {
  FIGMA_TOKEN_FILES,
  safeParseFigmaTokens,
  type FigmaTokenFiles,
} from "@gyeol-ui/figma-export";
import { useEffect, useRef, useState } from "react";
import type { MainMessage } from "../@shared/messages.type.ts";
import { readMainFiles } from "./@shared/read-main-files.ts";
import type { SyncTarget } from "./@shared/sync-target.type.ts";
import { SyncPanel } from "./@shared/SyncPanel.tsx";
import { findSyncBlockReason } from "./TokenExport.helper/find-sync-block-reason.ts";
import {
  toFigmaExport,
  UnsupportedVariablesError,
} from "./TokenExport.helper/to-figma-export.ts";
import type { VariablesSnapshot } from "../@shared/variables-snapshot.type.ts";
import type { ExportState } from "./@shared/export-state.type.ts";
import { postToMain } from "./@shared/post-to-main.ts";
import { toExportPreview } from "./TokenExport.helper/to-export-preview.ts";
import { ExportStateView } from "./TokenExport.sub/ExportStateView.tsx";

/** "토큰 내보내기" 명령의 화면. Variables를 기본 export 파일로 바꿔 검증하고, `main`과 비교해 보여 준 뒤 figma-sync workflow로 동기화한다 */
export function TokenExport() {
  const [state, setState] = useState<ExportState>({ status: "reading" });
  // 다시 읽기를 누르면 앞서 시작한 main 읽기의 결과는 버린다
  const readCount = useRef(0);

  useEffect(() => {
    const onMessage = (
      event: MessageEvent<{ pluginMessage?: MainMessage }>,
    ) => {
      const message = event.data.pluginMessage;
      if (message === undefined) return;
      if (message.type === "read-failed") {
        setState({ status: "failed", problems: [message.message] });
        return;
      }
      if (message.type !== "variables") return;
      const checked = checkSnapshot(message.snapshot);
      if (checked.status !== "valid") {
        setState(checked);
        return;
      }
      setState({ status: "comparing" });
      const current = readCount.current;
      void readMainFiles(MAIN_TOKENS_DIR, { paths: TOKEN_FILE_PATHS })
        .then((main) => toExportPreview({ files: checked.files, main }))
        .catch((error: unknown): ExportState => ({
          status: "failed",
          problems: [error instanceof Error ? error.message : String(error)],
        }))
        .then((comparedState) => {
          if (current === readCount.current) setState(comparedState);
        });
    };
    window.addEventListener("message", onMessage);
    postToMain({ type: "read-variables" });
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const reread = () => {
    readCount.current += 1;
    setState({ status: "reading" });
    postToMain({ type: "read-variables" });
  };

  const busy = state.status === "reading" || state.status === "comparing";

  return (
    <main className="app">
      <header className="app-header">
        <h1>토큰 내보내기</h1>
        <button type="button" onClick={reread} disabled={busy}>
          다시 읽기
        </button>
      </header>
      <ExportStateView state={state} />
      <SyncPanel
        target={TOKEN_SYNC}
        files={state.status === "changed" ? state.files : undefined}
        removedCount={
          state.status === "changed" ? state.diff.removed.length : 0
        }
        blockReason={findSyncBlockReason(state)}
      />
    </main>
  );
}

/** 스냅샷을 기본 export 파일로 바꾸고 `@gyeol-ui/figma-export`의 규칙으로 검증한다. 통과해야 `main`과 비교한다 */
function checkSnapshot(
  snapshot: VariablesSnapshot,
):
  | { status: "valid"; files: FigmaTokenFiles }
  | Extract<ExportState, { status: "invalid" | "failed" }> {
  try {
    const files = toFigmaExport(snapshot);
    const parsed = safeParseFigmaTokens(files);
    if (!parsed.ok) return { status: "invalid", violations: parsed.violations };
    return { status: "valid", files };
  } catch (error) {
    if (error instanceof UnsupportedVariablesError) {
      return { status: "failed", problems: error.problems };
    }
    return {
      status: "failed",
      problems: [error instanceof Error ? error.message : String(error)],
    };
  }
}

/** 저장소 루트 기준 토큰 원본 디렉터리. 토큰 파일 경로(`Primitive/default.tokens.json`)는 이 디렉터리 기준이다 */
const MAIN_TOKENS_DIR = "packages/tokens/tokens";

/** `main`에서 읽는 토큰 파일 세 개. 한 번 읽을 때 인증 없는 요청을 세 번 쓴다 */
const TOKEN_FILE_PATHS = [
  FIGMA_TOKEN_FILES.primitive,
  FIGMA_TOKEN_FILES.semantic.light,
  FIGMA_TOKEN_FILES.semantic.dark,
];

const TOKEN_SYNC: SyncTarget = {
  scope: "tokens",
  workflow: { name: "figma-sync", input: "tokens" },
  noun: "토큰",
  defaultDescription: "Figma 토큰을 동기화한다",
  typeGuide:
    "feat는 토큰 추가나 값 변경, fix는 잘못된 값 바로잡기다. 토큰을 지우거나 이름을 바꾸면 !를 붙인다.",
};
