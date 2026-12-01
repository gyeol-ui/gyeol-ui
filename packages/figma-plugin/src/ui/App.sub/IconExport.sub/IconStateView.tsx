import type { FigmaIcon, FigmaIconDiff } from "@gyeol-ui/figma-export";
import type { IconExportState } from "../IconExport.helper/icon-export-state.type.ts";

/** Icons 페이지를 읽고, 검증하고, `main`과 비교한 결과를 보여 주는 패널. 비교했으면 추가, 삭제, 변경된 Icon을 그림으로 그린다 */
export function IconStateView({ state }: { state: IconExportState }) {
  if (state.status === "reading") {
    return <p className="muted">Icons 페이지를 읽는 중…</p>;
  }
  if (state.status === "needs-pat") {
    return (
      <section className="result">
        <h2>PAT가 필요하다</h2>
        <p className="muted">
          검증을 통과했다. main의 아이콘 SVG을 PAT로 읽어 비교하므로 아래에
          PAT를 저장한다.
        </p>
      </section>
    );
  }
  if (state.status === "comparing") {
    return <p className="muted">main의 아이콘 SVG와 비교하는 중…</p>;
  }
  if (state.status === "unchanged") {
    return (
      <section className="result">
        <h2>main과 같다</h2>
        <p className="muted">
          검증을 통과했고 main의 아이콘 SVG와 아이콘 단위로 같다.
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
        <p className="muted">내보낸 아이콘은 검증을 통과했다.</p>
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
                <code>{toIconName(violation.file)}</code>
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

function DiffView({ diff }: { diff: FigmaIconDiff }) {
  return (
    <section className="result">
      <h2>main과 비교</h2>
      <IconListSection kind="added" icons={diff.added} />
      <IconListSection kind="removed" icons={diff.removed} />
      {diff.changed.length > 0 && (
        <DiffSection kind="changed" count={diff.changed.length}>
          {diff.changed.map((change) => (
            <li key={change.name}>
              <code>{change.name}</code>
              <div className="change">
                <IconPicture svg={change.before} label="바뀌기 전" />
                <span className="muted">→</span>
                <IconPicture svg={change.after} label="바뀐 뒤" />
              </div>
            </li>
          ))}
        </DiffSection>
      )}
    </section>
  );
}

/** 추가되거나 삭제된 Icon 목록. 추가는 새 그림, 삭제는 지우기 전 그림을 그린다. Icon이 없으면 그리지 않는다 */
function IconListSection({
  kind,
  icons,
}: {
  kind: Exclude<DiffKind, "changed">;
  icons: readonly FigmaIcon[];
}) {
  if (icons.length === 0) return null;
  return (
    <DiffSection kind={kind} count={icons.length}>
      {icons.map((icon) => (
        <li key={icon.name} className="icon-item">
          <IconPicture svg={icon.svg} label={icon.name} />
          <code>{icon.name}</code>
        </li>
      ))}
    </DiffSection>
  );
}

/** 변경 종류 하나의 목록. 토큰 내보내기와 같은 표시와 색(추가 초록, 삭제 빨강, 변경 노랑)을 쓴다 */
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
  changed: { marker: "~", label: "변경" },
};

/**
 * Figma에서 내보낸 SVG를 그대로 그린다. `<img>`로 그려 SVG 안의 스크립트가 돌지 않게 한다.
 * Icon은 색을 신경 쓰지 않고 그리므로(대개 검은색) Figma 테마와 상관없이 밝은 바탕에 그린다
 */
function IconPicture({ svg, label }: { svg: string; label: string }) {
  return (
    <img
      className="icon-picture"
      src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
      alt={label}
      width={48}
      height={48}
    />
  );
}

/** Icon 파일 이름(`chevron-down.svg`)을 Figma에서 보는 컴포넌트 이름(`chevron-down`)으로 바꾼다 */
const toIconName = (file: string): string => file.replace(/\.svg$/, "");
