import type { FigmaIconFiles } from "@gyeol-ui/figma-export";
import { useEffect, useState } from "react";
import type { MainMessage } from "../../@shared/messages.type.ts";
import type { IconExportState } from "./IconExport.helper/icon-export-state.type.ts";
import { postToMain } from "../@shared/post-to-main.ts";
import { useMainPreview } from "./@shared/helper/use-main-preview.ts";
import { useStoredPat } from "./@shared/helper/use-stored-pat.ts";
import { readMainFiles } from "./@shared/helper/read-main-files.ts";
import type { SyncTarget } from "./@shared/sub/SyncPanel.helper/sync-target.type.ts";
import { SyncPanel } from "./@shared/sub/SyncPanel.tsx";
import { checkIconExport } from "./IconExport.helper/check-icon-export.ts";
import { findIconSyncBlockReason } from "./IconExport.helper/find-icon-sync-block-reason.ts";
import { toIconExportPreview } from "./IconExport.helper/to-icon-export-preview.ts";
import { IconStateView } from "./IconExport.sub/IconStateView.tsx";

/** "아이콘 내보내기" 명령의 화면. Icons 페이지의 Icon을 SVG로 내보내 검증하고, PAT로 읽은 `main`과 비교해 보여 준 뒤 figma-sync-icons workflow로 동기화한다 */
export function IconExport() {
  const pat = useStoredPat();
  const [checked, setChecked] = useState<CheckedIcons>({ status: "reading" });
  const preview = useMainPreview({
    files: checked.status === "valid" ? checked.files : undefined,
    pat,
    compare: compareWithMain,
  });
  const state: IconExportState =
    checked.status === "valid" ? (preview ?? { status: "comparing" }) : checked;

  useEffect(() => {
    const onMessage = (
      event: MessageEvent<{ pluginMessage?: MainMessage }>,
    ) => {
      const message = event.data.pluginMessage;
      if (message?.type === "read-failed") {
        setChecked({ status: "failed", problems: [message.message] });
      } else if (message?.type === "icons") {
        setChecked(checkIconExport(message.icons));
      }
    };
    window.addEventListener("message", onMessage);
    postToMain({ type: "read-icons" });
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const reread = () => {
    setChecked({ status: "reading" });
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
        pat={pat}
        files={state.status === "changed" ? state.files : undefined}
        removedCount={
          state.status === "changed" ? state.diff.removed.length : 0
        }
        blockReason={findIconSyncBlockReason(state)}
      />
    </main>
  );
}

/** Icons 페이지를 읽어 검증한 결과. 통과하면(`valid`) PAT로 `main`을 읽어 비교한다 */
type CheckedIcons =
  | { status: "valid"; files: FigmaIconFiles }
  | Extract<IconExportState, { status: "reading" | "invalid" | "failed" }>;

/** 검증을 통과한 아이콘 SVG 묶음을 PAT로 읽은 `main`의 아이콘 SVG와 비교한다. 던지지 않는다 */
const compareWithMain = async ({
  files,
  pat,
}: {
  files: FigmaIconFiles;
  pat: string;
}): Promise<IconExportState> => {
  try {
    const main = await readMainFiles({ dir: MAIN_ICONS_DIR, pat });
    return toIconExportPreview({ files, main });
  } catch (error) {
    return {
      status: "failed",
      problems: [error instanceof Error ? error.message : String(error)],
    };
  }
};

/** 저장소 루트 기준 아이콘 원본 SVG 디렉터리. figma-sync-icons workflow가 쓰는 곳과 같다 */
const MAIN_ICONS_DIR = "packages/icons/svg";

const ICON_SYNC: SyncTarget = {
  scope: "icons",
  workflow: { name: "figma-sync-icons", input: "icons" },
  defaultDescription: "Figma 아이콘을 동기화한다",
  typeGuide:
    "feat는 아이콘 추가나 모양 변경, fix는 잘못 그린 아이콘 바로잡기다. 아이콘을 지우거나 이름을 바꾸면 !를 붙인다.",
};
