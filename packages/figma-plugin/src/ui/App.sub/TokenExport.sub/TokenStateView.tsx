import type {
  FigmaTokenDiff,
  TokenEntry,
  TokenLocation,
  TokenValue,
} from "@gyeol-ui/figma-export";
import type { TokenExportState } from "../TokenExport.helper/token-export-state.type.ts";
import { toHex } from "./TokenStateView.helper.ts";

/** Variables와 Style을 읽고, 검증하고, `main`과 비교한 결과를 보여 주는 패널. 비교했으면 추가, 삭제, 값 변경 목록을 그린다 */
export function TokenStateView({ state }: { state: TokenExportState }) {
  if (state.status === "reading") {
    return <p className="muted">Variables와 Style을 읽는 중…</p>;
  }
  if (state.status === "needs-pat") {
    return (
      <section className="result">
        <h2>PAT가 필요하다</h2>
        <p className="muted">
          검증을 통과했다. main의 토큰 파일을 PAT로 읽어 비교하므로 아래에 PAT를
          저장한다.
        </p>
      </section>
    );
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
                {violation.path !== undefined && <code>{violation.path}</code>}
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
                  <TokenValueView value={change.before} path={change.path} />
                </span>
                <span className="muted">→</span>
                <span className="after">
                  <TokenValueView value={change.after} path={change.path} />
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
          <TokenValueView value={entry.value} path={entry.path} />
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
 * 숫자는 tokens 빌드처럼 `font.weight`만 단위 없이, 나머지는 px로 쓴다.
 * Text Style과 Effect Style은 필드마다 가리키는 변수를 한 줄씩 쓴다. 여러 겹 그림자는 겹마다 번호를 붙인다
 */
function TokenValueView({
  value,
  path,
}: {
  value: TokenValue;
  /** 토큰 경로. 숫자의 단위를 정한다 */
  path: string;
}) {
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
  if (value.kind === "typography") {
    return (
      <span className="value">
        <span className="value-kind">Text Style</span>
        <FieldReferences fields={value.fields} />
      </span>
    );
  }
  if (value.kind === "shadow") {
    return (
      <span className="value">
        <span className="value-kind">Effect Style</span>
        {value.layers.map((layer, i) => (
          <span key={i} className="shadow-layer">
            {value.layers.length > 1 && (
              <span className="muted">겹 {i + 1}</span>
            )}
            <FieldReferences fields={layer} />
          </span>
        ))}
      </span>
    );
  }
  if (value.kind === "number") {
    return (
      <span className="value">
        <span className="value-kind">숫자</span>
        <code>
          {value.value}
          {path.startsWith("font.weight.") ? "" : "px"}
        </code>
      </span>
    );
  }
  if (value.kind === "duration") {
    return (
      <span className="value">
        <span className="value-kind">시간</span>
        <code>{value.ms}ms</code>
      </span>
    );
  }
  if (value.kind === "easing" || value.kind === "string") {
    return (
      <span className="value">
        <span className="value-kind">
          {value.kind === "easing" ? "easing" : "문자열"}
        </span>
        <code>{value.value}</code>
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

/** Style의 필드마다 `필드: 가리키는 변수(Figma 변수 이름)`를 한 줄씩 쓴다 */
function FieldReferences({
  fields,
}: {
  fields: Readonly<Record<string, string | undefined>>;
}) {
  return (
    <span className="field-references">
      {Object.entries(fields).map(([field, target]) => (
        <code key={field}>
          {field}: {target === undefined ? "" : toFigmaName(target)}
        </code>
      ))}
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
