import {
  parseFigmaTokens,
  TokenValidationError,
  type FigmaTokenDiff,
  type FigmaTokenFiles,
  type TokenEntry,
  type TokenLocation,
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
  toHex,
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
      void readMainTokenFiles()
        .then((main) => toExportPreview({ files: checked.files, main }))
        .catch((error: unknown): ExportState => ({
          status: "failed",
          problems: [error instanceof Error ? error.message : String(error)],
        }))
        .then((next) => {
          if (current === readCount.current) setState(next);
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
        <h2>main과 비교하지 못했다</h2>
        <p>{state.reason}</p>
        <p className="muted">내보낸 파일은 검증을 통과했다.</p>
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
      <TokenEntrySection kind="added" entries={diff.added} />
      <TokenEntrySection kind="removed" entries={diff.removed} />
      {diff.changed.length > 0 && (
        <DiffSection kind="changed" count={diff.changed.length}>
          {diff.changed.map((change) => (
            <li key={toLocationKey(change)}>
              <TokenLocationView location={change} />
              <div className="change">
                <span className="before">
                  <TokenValueView value={change.before} />
                </span>
                <span className="muted">→</span>
                <span className="after">
                  <TokenValueView value={change.after} />
                </span>
              </div>
            </li>
          ))}
        </DiffSection>
      )}
    </section>
  );
}

/** 추가되거나 삭제된 토큰 목록. 토큰이 없으면 그리지 않는다 */
function TokenEntrySection({
  kind,
  entries,
}: {
  kind: Exclude<DiffKind, "changed">;
  entries: readonly TokenEntry[];
}) {
  if (entries.length === 0) return null;
  return (
    <DiffSection kind={kind} count={entries.length}>
      {entries.map((entry) => (
        <li key={toLocationKey(entry)}>
          <TokenLocationView location={entry} />
          <TokenValueView value={entry.value} />
        </li>
      ))}
    </DiffSection>
  );
}

/** 변경 종류 하나의 목록. 종류마다 표시와 색(추가 초록, 삭제 빨강, 값 변경 노랑)을 달리해 한눈에 구분되게 한다 */
function DiffSection({
  kind,
  count,
  children,
}: {
  kind: DiffKind;
  count: number;
  children: React.ReactNode;
}) {
  const { marker, label } = DIFF_KINDS[kind];
  return (
    <div className={`diff-section ${kind}`}>
      <h3>
        <span className="diff-marker" aria-hidden="true">
          {marker}
        </span>
        {label} {count}개
      </h3>
      <ul className="items">{children}</ul>
    </div>
  );
}

type DiffKind = "added" | "removed" | "changed";

const DIFF_KINDS: Record<DiffKind, { marker: string; label: string }> = {
  added: { marker: "+", label: "추가" },
  removed: { marker: "−", label: "삭제" },
  changed: { marker: "~", label: "값 변경" },
};

function TokenLocationView({ location }: { location: TokenLocation }) {
  return (
    <div className="item-path">
      <code>
        {location.collection}/{location.mode}
      </code>
      <code>{toFigmaName(location.path)}</code>
    </div>
  );
}

/**
 * 비교에 쓴 토큰의 의미를 종류 라벨과 함께 보여 준다. 실제 색이면 색 견본을 함께 그린다.
 * 숫자는 px로 쓴다. 검증 규칙상 number는 spacing과 radius에만 있고 tokens 빌드가 px dimension으로 바꾼다
 */
function TokenValueView({ value }: { value: TokenValue }) {
  if (value.kind === "alias") {
    return (
      <span className="value">
        <span className="value-kind">참조</span>
        <code>{toFigmaName(value.target)}</code>
      </span>
    );
  }
  if (value.kind === "composed-color") {
    return (
      <span className="value">
        <span className="value-kind">참조 + 불투명도</span>
        <code>
          {toFigmaName(value.target)} {value.opacity}%
        </code>
      </span>
    );
  }
  if (value.kind === "color") {
    const hex = toHex(value.components);
    return (
      <span className="value">
        <span className="value-kind">색</span>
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
  if (value.kind === "number") {
    return (
      <span className="value">
        <span className="value-kind">숫자</span>
        <code>{value.value}px</code>
      </span>
    );
  }
  return (
    <span className="value">
      <span className="value-kind">기타</span>
      <code>{JSON.stringify(value.value)}</code>
    </span>
  );
}

/** 토큰 경로(`color.blue.600`)를 Figma Variables 창에서 보는 이름(`color/blue/600`)으로 바꾼다 */
const toFigmaName = (path: string): string => path.replaceAll(".", "/");

const toLocationKey = ({ collection, mode, path }: TokenLocation): string =>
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
