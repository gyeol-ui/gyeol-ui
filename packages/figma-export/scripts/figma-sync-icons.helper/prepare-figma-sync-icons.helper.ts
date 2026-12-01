import type { FigmaIconDiff } from "../../src/index.ts";

/**
 * Icon 단위 변경 목록을 동기화 PR 본문(Markdown)으로 쓴다.
 * 추가, 변경, 삭제를 Icon 이름 목록 하나씩으로 나누고, 비어 있는 목록은 쓰지 않는다.
 */
export function formatSyncIconsPrBody(diff: FigmaIconDiff): string {
  const sections = [
    formatNameList({
      heading: "추가",
      names: diff.added.map(({ name }) => name),
    }),
    formatNameList({
      heading: "변경",
      names: diff.changed.map(({ name }) => name),
    }),
    formatNameList({
      heading: "삭제",
      names: diff.removed.map(({ name }) => name),
    }),
  ].filter((section) => section !== undefined);
  return [INTRO, ...sections].join("\n\n") + "\n";
}

/** Icon 하나가 한 줄인 목록을 쓴다. 이름이 없으면 undefined다. 이름은 검증한 kebab-case라 이스케이프하지 않는다 */
function formatNameList({
  heading,
  names,
}: {
  heading: string;
  names: readonly string[];
}): string | undefined {
  if (names.length === 0) return undefined;
  return [
    `## ${heading} (${names.length})`,
    "",
    ...names.map((name) => `- \`${name}\``),
  ].join("\n");
}

const INTRO =
  "Figma `Icons` 페이지의 Icon을 `figma-sync-icons` workflow로 동기화한다. 아래는 `main`의 아이콘 SVG와 Icon 단위로 비교한 변경 목록이다.";
