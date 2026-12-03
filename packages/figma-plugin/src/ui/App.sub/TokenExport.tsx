import {
  FIGMA_TOKEN_FILES,
  safeParseFigmaTokens,
  type FigmaTokenFiles,
} from "@gyeol-ui/figma-export";
import { useEffect, useState } from "react";
import type { MainMessage } from "../../@shared/messages.type.ts";
import { readMainFiles } from "./@shared/helper/read-main-files.ts";
import type { SyncTarget } from "./@shared/sub/SyncPanel.helper/sync-target.type.ts";
import { SyncPanel } from "./@shared/sub/SyncPanel.tsx";
import { findTokenSyncBlockReason } from "./TokenExport.helper/find-token-sync-block-reason.ts";
import {
  toFigmaExport,
  UnsupportedVariablesError,
} from "./TokenExport.helper/to-figma-export.ts";
import type { TokenSourceSnapshot } from "../../@shared/styles-snapshot.type.ts";
import { UnsupportedStylesError } from "./TokenExport.helper/to-style-file.ts";
import type { TokenExportState } from "./TokenExport.helper/token-export-state.type.ts";
import { postToMain } from "../@shared/post-to-main.ts";
import { useMainPreview } from "./@shared/helper/use-main-preview.ts";
import { useStoredPat } from "./@shared/helper/use-stored-pat.ts";
import { toTokenExportPreview } from "./TokenExport.helper/to-token-export-preview.ts";
import { TokenStateView } from "./TokenExport.sub/TokenStateView.tsx";

/** "토큰 내보내기" 명령의 화면. Variables와 Style을 토큰 파일로 바꿔 검증하고, PAT로 읽은 `main`과 비교해 보여 준 뒤 figma-sync workflow로 동기화한다 */
export function TokenExport() {
  const pat = useStoredPat();
  const [checked, setChecked] = useState<CheckedSnapshot>({
    status: "reading",
  });
  const preview = useMainPreview({
    files: checked.status === "valid" ? checked.files : undefined,
    pat,
    compare: compareWithMain,
  });
  const state: TokenExportState =
    checked.status === "valid" ? (preview ?? { status: "comparing" }) : checked;

  useEffect(() => {
    const onMessage = (
      event: MessageEvent<{ pluginMessage?: MainMessage }>,
    ) => {
      const message = event.data.pluginMessage;
      if (message?.type === "read-failed") {
        setChecked({ status: "failed", problems: [message.message] });
      } else if (message?.type === "token-sources") {
        setChecked(checkSnapshot(message.snapshot));
      }
    };
    window.addEventListener("message", onMessage);
    postToMain({ type: "read-token-sources" });
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const reread = () => {
    setChecked({ status: "reading" });
    postToMain({ type: "read-token-sources" });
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
      <TokenStateView state={state} />
      <SyncPanel
        target={TOKEN_SYNC}
        pat={pat}
        files={state.status === "changed" ? state.files : undefined}
        removedCount={
          state.status === "changed" ? state.diff.removed.length : 0
        }
        blockReason={findTokenSyncBlockReason(state)}
      />
    </main>
  );
}

/** Variables와 Style을 읽어 검증한 결과. 통과하면(`valid`) PAT로 `main`을 읽어 비교한다 */
type CheckedSnapshot =
  | { status: "valid"; files: FigmaTokenFiles }
  | Extract<TokenExportState, { status: "reading" | "invalid" | "failed" }>;

/** 검증을 통과한 토큰 파일을 PAT로 읽은 `main`의 토큰 파일과 비교한다. 던지지 않는다 */
const compareWithMain = async ({
  files,
  pat,
}: {
  files: FigmaTokenFiles;
  pat: string;
}): Promise<TokenExportState> => {
  try {
    const main = await readMainFiles({
      dir: MAIN_TOKENS_DIR,
      pat,
      paths: TOKEN_FILE_PATHS,
      // 첫 동기화 전의 main에는 Style 파일이 없다
      optionalPaths: [FIGMA_TOKEN_FILES.style],
    });
    return toTokenExportPreview({ files, main });
  } catch (error) {
    return {
      status: "failed",
      problems: [error instanceof Error ? error.message : String(error)],
    };
  }
};

/** 스냅샷을 토큰 파일로 바꾸고 `@gyeol-ui/figma-export`의 규칙으로 검증한다. 통과해야 `main`과 비교한다 */
function checkSnapshot(
  snapshot: TokenSourceSnapshot,
):
  | { status: "valid"; files: FigmaTokenFiles }
  | Extract<TokenExportState, { status: "invalid" | "failed" }> {
  try {
    const files = toFigmaExport(snapshot);
    const parsed = safeParseFigmaTokens(files);
    if (!parsed.ok) return { status: "invalid", violations: parsed.violations };
    return { status: "valid", files };
  } catch (error) {
    if (
      error instanceof UnsupportedVariablesError ||
      error instanceof UnsupportedStylesError
    ) {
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

/** `main`에 반드시 있는 토큰 파일 세 개 */
const TOKEN_FILE_PATHS = [
  FIGMA_TOKEN_FILES.primitive,
  FIGMA_TOKEN_FILES.semantic.light,
  FIGMA_TOKEN_FILES.semantic.dark,
];

const TOKEN_SYNC: SyncTarget = {
  scope: "tokens",
  workflow: { name: "figma-sync", input: "tokens" },
  defaultDescription: "Figma 토큰을 동기화한다",
  typeGuide:
    "feat는 토큰 추가나 값 변경, fix는 잘못된 값 바로잡기다. 토큰을 지우거나 이름을 바꾸면 !를 붙인다.",
};
