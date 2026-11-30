import {
  parseFigmaTokens,
  TokenValidationError,
  type FigmaTokenFiles,
  type Violation,
} from "@gyeol-ui/tokens/figma";
import { useEffect, useState } from "react";
import type { MainMessage, UiMessage } from "../messages.ts";
import {
  toFigmaExport,
  UnsupportedVariablesError,
} from "../to-figma-export.ts";
import type { VariablesSnapshot } from "../variables-snapshot.ts";

export function App() {
  const [result, setResult] = useState<CheckResult>({ status: "reading" });

  useEffect(() => {
    const onMessage = (
      event: MessageEvent<{ pluginMessage?: MainMessage }>,
    ) => {
      const message = event.data.pluginMessage;
      if (message === undefined) return;
      setResult(
        message.type === "variables"
          ? checkSnapshot(message.snapshot)
          : { status: "failed", problems: [message.message] },
      );
    };
    window.addEventListener("message", onMessage);
    postToMain({ type: "read-variables" });
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const reread = () => {
    setResult({ status: "reading" });
    postToMain({ type: "read-variables" });
  };

  return (
    <main className="app">
      <header className="app-header">
        <h1>토큰 내보내기</h1>
        <button
          type="button"
          onClick={reread}
          disabled={result.status === "reading"}
        >
          다시 읽기
        </button>
      </header>
      <CheckResultView result={result} />
    </main>
  );
}

function CheckResultView({ result }: { result: CheckResult }) {
  if (result.status === "reading") {
    return <p className="muted">Variables를 읽는 중…</p>;
  }
  if (result.status === "passed") {
    return (
      <section className="result passed">
        <h2>검증 통과</h2>
        <p className="muted">
          Variables를 기본 export 파일 {Object.keys(result.files).length}
          개로 바꿨고 규칙을 모두 지킨다.
        </p>
        <ul className="files">
          {Object.keys(result.files).map((file) => (
            <li key={file}>
              <code>{file}</code>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if (result.status === "invalid") {
    return (
      <section className="result invalid">
        <h2>규칙 위반 {result.violations.length}곳</h2>
        <ul className="violations">
          {result.violations.map((violation, i) => (
            <li key={i}>
              <div className="violation-path">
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
      <ul className="violations">
        {result.problems.map((problem, i) => (
          <li key={i}>{problem}</li>
        ))}
      </ul>
    </section>
  );
}

type CheckResult =
  | { status: "reading" }
  | { status: "passed"; files: FigmaTokenFiles }
  | { status: "invalid"; violations: readonly Violation[] }
  | { status: "failed"; problems: readonly string[] };

/** 스냅샷을 기본 export 파일로 바꾸고 `@gyeol-ui/tokens/figma`의 규칙으로 검증한다 */
function checkSnapshot(snapshot: VariablesSnapshot): CheckResult {
  try {
    const files = toFigmaExport(snapshot);
    parseFigmaTokens(files);
    return { status: "passed", files };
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

/** 토큰 파일 경로(`Semantic/dark.tokens.json`)를 Figma에서 보는 collection/mode(`Semantic/dark`)로 바꾼다 */
const toCollectionMode = (file: string): string =>
  file.replace(/\.tokens\.json$/, "");
