import {
  parseFigmaTokens,
  TokenValidationError,
  type FigmaTokenFiles,
} from "@gyeol-ui/tokens/figma";
import { useEffect, useRef, useState } from "react";
import type { MainMessage } from "../@shared/messages.type.ts";
import { readMainTokenFiles } from "./App.helper/read-main-token-files.ts";
import {
  toFigmaExport,
  UnsupportedVariablesError,
} from "./App.helper/to-figma-export.ts";
import type { VariablesSnapshot } from "../@shared/variables-snapshot.type.ts";
import type { ExportState } from "./@shared/export-state.type.ts";
import { postToMain } from "./@shared/post-to-main.ts";
import { toExportPreview } from "./App.helper/to-export-preview.ts";
import { ExportStateView } from "./App.sub/ExportStateView.tsx";
import { SyncPanel } from "./App.sub/SyncPanel.tsx";

export function App() {
  const { state, reread } = useExportState();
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
      <SyncPanel state={state} />
    </main>
  );
}

/**
 * main에 Variables를 요청해 기본 export로 바꾸고, 검증하고, `main`의 토큰 파일과 비교한 상태.
 * `reread`로 다시 시작하면 앞서 시작한 비교의 결과는 버린다
 */
function useExportState(): { state: ExportState; reread: () => void } {
  const [state, setState] = useState<ExportState>({ status: "reading" });
  // 다시 읽기를 누를 때마다 올린다. 비교가 끝났을 때 값이 바뀌었으면 그 결과는 버린다
  const readCount = useRef(0);

  useEffect(() => {
    const onMessage = (
      event: MessageEvent<{ pluginMessage?: MainMessage }>,
    ) => {
      const message = event.data.pluginMessage;
      // PAT 메시지는 SyncPanel이 받는다
      if (message === undefined || message.type === "pat") return;
      if (message.type === "read-failed") {
        setState({ status: "failed", problems: [message.message] });
        return;
      }
      const checked = checkSnapshot(message.snapshot);
      if (checked.status !== "valid") {
        setState(checked);
        return;
      }
      setState({ status: "comparing" });
      const current = readCount.current;
      void readMainTokenFiles()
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

  return { state, reread };
}

/** 스냅샷을 기본 export 파일로 바꾸고 `@gyeol-ui/tokens/figma`의 규칙으로 검증한다. 통과해야 `main`과 비교한다 */
function checkSnapshot(
  snapshot: VariablesSnapshot,
):
  | { status: "valid"; files: FigmaTokenFiles }
  | Extract<ExportState, { status: "invalid" | "failed" }> {
  try {
    const files = toFigmaExport(snapshot);
    parseFigmaTokens(files);
    return { status: "valid", files };
  } catch (error) {
    if (error instanceof TokenValidationError) {
      return { status: "invalid", violations: error.violations };
    }
    if (error instanceof UnsupportedVariablesError) {
      return { status: "failed", problems: error.problems };
    }
    return {
      status: "failed",
      problems: [error instanceof Error ? error.message : String(error)],
    };
  }
}
