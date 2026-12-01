import { useEffect, useRef, useState } from "react";
import type { MainMessage } from "../@shared/messages.type.ts";
import type { IconExportState } from "./@shared/icon-export-state.type.ts";
import { postToMain } from "./@shared/post-to-main.ts";
import { readMainFiles } from "./@shared/read-main-files.ts";
import type { SyncTarget } from "./@shared/sync-target.type.ts";
import { SyncPanel } from "./@shared/SyncPanel.tsx";
import { checkIconExport } from "./IconExport.helper/check-icon-export.ts";
import { findIconSyncBlockReason } from "./IconExport.helper/find-icon-sync-block-reason.ts";
import { toIconExportPreview } from "./IconExport.helper/to-icon-export-preview.ts";
import { IconStateView } from "./IconExport.sub/IconStateView.tsx";

/** "아이콘 내보내기" 명령의 화면. Icons 페이지의 Icon을 SVG로 내보내 검증하고, `main`과 비교해 보여 준 뒤 figma-sync-icons workflow로 동기화한다 */
export function IconExport() {
  const [state, setState] = useState<IconExportState>({ status: "reading" });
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
      if (message.type !== "icons") return;
      const checked = checkIconExport(message.icons);
      if (checked.status !== "valid") {
        setState(checked);
        return;
      }
      setState({ status: "comparing" });
      const current = readCount.current;
      void readMainFiles(MAIN_ICONS_DIR, { knownFiles: checked.files })
        .then((main) => toIconExportPreview({ files: checked.files, main }))
        .catch((error: unknown): IconExportState => ({
          status: "failed",
          problems: [error instanceof Error ? error.message : String(error)],
        }))
        .then((comparedState) => {
          if (current === readCount.current) setState(comparedState);
        });
    };
    window.addEventListener("message", onMessage);
    postToMain({ type: "read-icons" });
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const reread = () => {
    readCount.current += 1;
    setState({ status: "reading" });
    postToMain({ type: "read-icons" });
  };

  const busy = state.status === "reading" || state.status === "comparing";

  return (
    <main className="app">
      <header className="app-header">
        <h1>아이콘 내보내기</h1>
        <button type="button" onClick={reread} disabled={busy}>
          다시 읽기
        </button>
      </header>
      <IconStateView state={state} />
      <SyncPanel
        target={ICON_SYNC}
        files={state.status === "changed" ? state.files : undefined}
        removedCount={
          state.status === "changed" ? state.diff.removed.length : 0
        }
        blockReason={findIconSyncBlockReason(state)}
      />
    </main>
  );
}

/** 저장소 루트 기준 아이콘 원본 SVG 디렉터리. figma-sync-icons workflow가 쓰는 곳과 같다 */
const MAIN_ICONS_DIR = "packages/icons/svg";

const ICON_SYNC: SyncTarget = {
  scope: "icons",
  workflow: { name: "figma-sync-icons", input: "icons" },
  noun: "Icon",
  defaultDescription: "Figma 아이콘을 동기화한다",
  typeGuide:
    "feat는 Icon 추가나 모양 변경, fix는 잘못 그린 Icon 바로잡기다. Icon을 지우거나 이름을 바꾸면 !를 붙인다.",
};
