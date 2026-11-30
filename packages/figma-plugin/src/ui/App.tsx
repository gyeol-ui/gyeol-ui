import {
  parseFigmaTokens,
  TokenValidationError,
  type FigmaTokenDiff,
  type FigmaTokenFiles,
  type TokenCollectionMode,
  type TokenValue,
} from "@gyeol-ui/tokens/figma";
import { useEffect, useRef, useState } from "react";
import type { MainMessage, UiMessage } from "../messages.ts";
import { readMainTokenFiles } from "../read-main-token-files.ts";
import {
  toFigmaExport,
  UnsupportedVariablesError,
} from "../to-figma-export.ts";
import type { VariablesSnapshot } from "../variables-snapshot.ts";
import {
  findSyncBlockReason,
  toExportPreview,
  type ExportState,
} from "./App.helper.ts";

export function App() {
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
      const checked = checkSnapshot(message.snapshot);
      if (checked.status !== "valid") {
        setState(checked);
        return;
      }
      setState({ status: "comparing" });
      const current = readCount.current;
      void readMainTokenFiles().then((main) => {
        if (current !== readCount.current) return;
        setState(toExportPreview({ files: checked.files, main }));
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

  const syncBlockReason = findSyncBlockReason(state);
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
      {/* 동기화 동작(PAT, dispatch)은 #77에서 붙인다 */}
      <footer className="app-footer">
        <button
          type="button"
          className="primary"
          disabled={syncBlockReason !== undefined}
        >
          동기화
        </button>
        {syncBlockReason !== undefined && (
          <p className="muted">{syncBlockReason}</p>
        )}
      </footer>
    </main>
  );
}

function ExportStateView({ state }: { state: ExportState }) {
  if (state.status === "reading") {
    return <p className="muted">Variables를 읽는 중…</p>;
  }
  if (state.status === "comparing") {
    return <p className="muted">main의 토큰 파일과 비교하는 중…</p>;
  }
  if (state.status === "unchanged") {
    return (
      <section className="result">
        <h2>main과 같다</h2>
        <p className="muted">
          검증을 통과했고 main의 토큰 파일과 토큰 단위로 같다.
        </p>
      </section>
    );
  }
  if (state.status === "changed") return <DiffView diff={state.diff} />;
  if (state.status === "main-unavailable") {
    return (
      <section className="result invalid">
        <h2>main을 읽지 못했다</h2>
        <p>{state.reason}</p>
        <p className="muted">
          검증은 통과했다. 비교하려면 잠시 뒤 다시 읽는다.
        </p>
      </section>
    );
  }
  if (state.status === "invalid") {
    return (
      <section className="result invalid">
        <h2>규칙 위반 {state.violations.length}곳</h2>
        <ul className="items">
          {state.violations.map((violation, i) => (
            <li key={i}>
              <div className="item-path">
                <code>{toCollectionMode(violation.file)}</code>
                {violation.path !== "" && <code>{violation.path}</code>}
              </div>
              <div>{violation.detail}</div>
              <div className="muted">{violation.rule}</div>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  return (
    <section className="result invalid">
      <h2>내보낼 수 없다</h2>
      <ul className="items">
        {state.problems.map((problem, i) => (
          <li key={i}>{problem}</li>
        ))}
      </ul>
    </section>
  );
}

function DiffView({ diff }: { diff: FigmaTokenDiff }) {
  return (
    <section className="result">
      <h2>main과 비교</h2>
      {diff.added.length > 0 && (
        <DiffSection title={`추가 ${diff.added.length}개`}>
          {diff.added.map((entry) => (
            <li key={toLocationKey(entry)}>
              <TokenLocationView location={entry} />
              <TokenValueView value={entry.value} />
            </li>
          ))}
        </DiffSection>
      )}
      {diff.removed.length > 0 && (
        <DiffSection title={`삭제 ${diff.removed.length}개`}>
          {diff.removed.map((entry) => (
            <li key={toLocationKey(entry)}>
              <TokenLocationView location={entry} />
              <TokenValueView value={entry.value} />
            </li>
          ))}
        </DiffSection>
      )}
      {diff.changed.length > 0 && (
        <DiffSection title={`값 변경 ${diff.changed.length}개`}>
          {diff.changed.map((change) => (
            <li key={toLocationKey(change)}>
              <TokenLocationView location={change} />
              <div className="change">
                <TokenValueView value={change.before} />
                <span className="muted">→</span>
                <TokenValueView value={change.after} />
              </div>
            </li>
          ))}
        </DiffSection>
      )}
    </section>
  );
}

function DiffSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="diff-section">
      <h3>{title}</h3>
      <ul className="items">{children}</ul>
    </div>
  );
}

function TokenLocationView({
  location,
}: {
  location: TokenCollectionMode & { path: string };
}) {
  return (
    <div className="item-path">
      <code>
        {location.collection}/{location.mode}
      </code>
      <code>{location.path}</code>
    </div>
  );
}

/** 비교에 쓴 토큰의 의미를 보여 준다. 실제 색이면 색 견본을 함께 그린다 */
function TokenValueView({ value }: { value: TokenValue }) {
  if (value.kind === "alias") return <code>{`{${value.target}}`}</code>;
  if (value.kind === "composed-color") {
    return (
      <code>
        {`{${value.target}}`} 불투명도 {value.opacity}%
      </code>
    );
  }
  if (value.kind === "color") {
    const hex = toHex(value.components);
    return (
      <span className="color-value">
        <span
          className="swatch"
          style={{ background: hex, opacity: value.alpha }}
        />
        <code>
          {hex}
          {value.alpha < 1 && ` 알파 ${value.alpha}`}
        </code>
      </span>
    );
  }
  if (value.kind === "number") return <code>{value.value}</code>;
  return <code>{JSON.stringify(value.value)}</code>;
}

/** sRGB components(0–1)를 `#RRGGBB`로 쓴다 */
const toHex = (components: readonly number[]): string =>
  `#${components
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`;

const toLocationKey = ({
  collection,
  mode,
  path,
}: TokenCollectionMode & { path: string }): string =>
  `${collection}/${mode}/${path}`;

/** 토큰 파일 경로(`Semantic/dark.tokens.json`)를 Figma에서 보는 collection/mode(`Semantic/dark`)로 바꾼다 */
const toCollectionMode = (file: string): string =>
  file.replace(/\.tokens\.json$/, "");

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

const postToMain = (message: UiMessage) =>
  parent.postMessage({ pluginMessage: message }, "*");
