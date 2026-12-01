import type { FileBundle } from "@gyeol-ui/figma-export";
import { useEffect, useState } from "react";
import type { MainMessage } from "../../@shared/messages.type.ts";
import { postToMain } from "./post-to-main.ts";
import { findBreakingHint } from "./SyncPanel.helper/find-breaking-hint.ts";
import {
  formatPrTitle,
  type PrType,
} from "./SyncPanel.helper/format-pr-title.ts";
import {
  dispatchSyncWorkflow,
  verifyPat,
} from "./SyncPanel.helper/github-sync.ts";
import type { SyncTarget } from "./sync-target.type.ts";

/**
 * PAT를 저장하고, PR 제목을 정해 동기화 workflow를 실행시키는 영역. 실행하면 workflow 실행 링크를 보여 준다.
 * 토큰 명령과 아이콘 명령이 함께 쓴다. PAT는 같은 플러그인의 clientStorage에 있어 두 명령이 같은 PAT를 쓴다.
 * - `files`: 동기화할 파일 묶음. `main`과 비교해 바뀐 것이 없으면 `undefined`다
 * - `removedCount`: `main`에서 삭제된 것의 개수. `!`를 권하는 데 쓴다
 * - `blockReason`: 명령의 상태(읽는 중, 위반, 변경 없음 등)로 동기화를 막는 이유
 */
export function SyncPanel({
  target,
  files,
  removedCount,
  blockReason,
}: {
  target: SyncTarget;
  files: FileBundle | undefined;
  removedCount: number;
  blockReason: string | undefined;
}) {
  const pat = useStoredPat();
  const [type, setType] = useState<PrType>("feat");
  const [breaking, setBreaking] = useState(false);
  const [description, setDescription] = useState(target.defaultDescription);
  const [dispatch, setDispatch] = useState<DispatchState>({ status: "idle" });

  const breakingHint = findBreakingHint({
    noun: target.noun,
    removedCount,
    breaking,
  });
  const syncBlockReason =
    blockReason ??
    (pat === null ? "PAT를 먼저 저장한다." : undefined) ??
    (description.trim() === "" ? "PR 설명을 입력한다." : undefined);
  const dispatching = dispatch.status === "dispatching";
  // 다시 읽어 파일이 바뀌면 앞선 실행 결과는 보여 주지 않는다
  const result =
    dispatch.status !== "idle" && dispatch.files === files
      ? dispatch
      : undefined;
  const title = formatPrTitle({
    scope: target.scope,
    type,
    breaking,
    description,
  });

  const sync = () => {
    if (files === undefined || pat === null || pat === undefined) return;
    setDispatch({ status: "dispatching", files });
    void dispatchSyncWorkflow({
      pat,
      workflow: target.workflow,
      files,
      title,
    }).then((response) =>
      setDispatch(
        response.ok
          ? { status: "dispatched", files, runUrl: response.runUrl }
          : { status: "failed", files, reason: response.reason },
      ),
    );
  };

  return (
    <footer className="app-footer">
      <PatSection pat={pat} />
      <section className="sync">
        <h2>PR 제목</h2>
        <div className="title-row">
          <select
            aria-label="타입"
            value={type}
            onChange={(event) =>
              setType(event.target.value === "fix" ? "fix" : "feat")
            }
          >
            <option value="feat">feat</option>
            <option value="fix">fix</option>
          </select>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={breaking}
              onChange={(event) => setBreaking(event.target.checked)}
            />
            !
          </label>
          <input
            type="text"
            aria-label="설명"
            className="grow"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <p className="muted">
          <code>{title}</code>
        </p>
        <p className="muted">{target.typeGuide}</p>
        {breakingHint !== undefined && (
          <p className="warning">{breakingHint}</p>
        )}
        <div className="sync-row">
          <button
            type="button"
            className="primary"
            disabled={syncBlockReason !== undefined || dispatching}
            onClick={sync}
          >
            {dispatching ? "실행하는 중…" : "동기화"}
          </button>
          {syncBlockReason !== undefined && (
            <p className="muted">{syncBlockReason}</p>
          )}
        </div>
        {result?.status === "dispatched" && (
          <p>
            {target.workflow.name} workflow를 실행했다.{" "}
            <a href={result.runUrl} target="_blank" rel="noreferrer">
              실행 보기
            </a>
          </p>
        )}
        {result?.status === "failed" && (
          <p className="danger">{result.reason}</p>
        )}
      </section>
    </footer>
  );
}

/** main의 clientStorage에 저장된 PAT. 읽는 중이면 `undefined`, 없으면 `null`이다 */
function useStoredPat(): string | null | undefined {
  const [pat, setPat] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const onMessage = (
      event: MessageEvent<{ pluginMessage?: MainMessage }>,
    ) => {
      const message = event.data.pluginMessage;
      if (message?.type === "pat") setPat(message.pat);
    };
    window.addEventListener("message", onMessage);
    postToMain({ type: "read-pat" });
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return pat;
}

/** PAT 입력과 지우기. 입력한 PAT는 GitHub로 확인한 뒤에만 저장한다 */
function PatSection({ pat }: { pat: string | null | undefined }) {
  const [input, setInput] = useState("");
  const [check, setCheck] = useState<
    { status: "idle" | "checking" } | { status: "failed"; reason: string }
  >({ status: "idle" });

  if (pat === undefined) return <p className="muted">PAT를 읽는 중…</p>;
  if (pat !== null) {
    return (
      <section className="pat">
        <h2>GitHub PAT</h2>
        <div className="sync-row">
          <p className="muted grow">저장한 PAT로 동기화한다.</p>
          <button
            type="button"
            onClick={() => postToMain({ type: "clear-pat" })}
          >
            PAT 지우기
          </button>
        </div>
      </section>
    );
  }

  const save = () => {
    const value = input.trim();
    setCheck({ status: "checking" });
    void verifyPat(value).then((response) => {
      if (!response.ok) {
        setCheck({ status: "failed", reason: response.reason });
        return;
      }
      setInput("");
      setCheck({ status: "idle" });
      postToMain({ type: "save-pat", pat: value });
    });
  };

  return (
    <section className="pat">
      <h2>GitHub PAT</h2>
      <form
        className="sync-row"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <input
          type="password"
          aria-label="GitHub PAT"
          className="grow"
          placeholder="github_pat_…"
          value={input}
          onChange={(event) => setInput(event.target.value)}
        />
        <button
          type="submit"
          disabled={input.trim() === "" || check.status === "checking"}
        >
          {check.status === "checking" ? "확인하는 중…" : "확인하고 저장"}
        </button>
      </form>
      {check.status === "failed" && <p className="danger">{check.reason}</p>}
      <p className="muted">
        gyeol-ui/gyeol-ui 저장소 하나에 Actions 쓰기 권한만 준 fine-grained
        PAT를 넣는다. 만료는 30일을 권한다. PAT는 이 기기의 Figma에만 저장된다.
      </p>
    </section>
  );
}

/** 동기화 실행 상태. 결과는 실행한 파일(`files`)과 함께 둬서 다시 읽은 뒤에는 앞선 결과를 보여 주지 않는다 */
type DispatchState =
  | { status: "idle" }
  | { status: "dispatching"; files: FileBundle }
  | { status: "dispatched"; files: FileBundle; runUrl: string }
  | { status: "failed"; files: FileBundle; reason: string };
