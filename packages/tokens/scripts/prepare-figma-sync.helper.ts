import type {
  FigmaTokenDiff,
  TokenCollectionMode,
  TokenValue,
} from "../src/index.ts";

/**
 * 토큰 단위 변경 목록을 동기화 PR 본문(Markdown)으로 쓴다.
 * 추가, 삭제, 값 변경을 표 하나씩으로 나누고, 비어 있는 표는 쓰지 않는다.
 */
export function formatSyncPrBody(diff: FigmaTokenDiff): string {
  const sections = [
    diff.added.length > 0 &&
      formatTable({
        heading: `추가 (${diff.added.length})`,
        columns: ["값"],
        rows: diff.added.map(({ value, ...location }) => ({
          location,
          path: location.path,
          values: [value],
        })),
      }),
    diff.removed.length > 0 &&
      formatTable({
        heading: `삭제 (${diff.removed.length})`,
        columns: ["지우기 전 값"],
        rows: diff.removed.map(({ value, ...location }) => ({
          location,
          path: location.path,
          values: [value],
        })),
      }),
    diff.changed.length > 0 &&
      formatTable({
        heading: `값 변경 (${diff.changed.length})`,
        columns: ["전", "후"],
        rows: diff.changed.map(({ before, after, ...location }) => ({
          location,
          path: location.path,
          values: [before, after],
        })),
      }),
  ].filter((section) => section !== false);
  return [INTRO, ...sections].join("\n\n") + "\n";
}

/**
 * 비교에 쓰는 토큰의 의미를 PR 본문에 쓸 짧은 문자열로 쓴다.
 * - alias는 참조 문자열(`{color.gray.900}`), Composed Color는 참조와 불투명도(`{color.white} 90%`)다
 * - 색은 `#RRGGBB`이고, 불투명하지 않으면 alpha를 붙인 `#RRGGBBAA`다
 */
export function formatTokenValue(value: TokenValue): string {
  switch (value.kind) {
    case "alias":
      return `{${value.target}}`;
    case "composed-color":
      return `{${value.target}} ${value.opacity}%`;
    case "color": {
      const channels =
        value.alpha < 1 ? [...value.components, value.alpha] : value.components;
      return `#${channels.map(toHexByte).join("")}`;
    }
    case "number":
      return String(value.value);
    default:
      return JSON.stringify(value.value);
  }
}

const INTRO =
  "Figma Variables를 `figma-sync` workflow로 동기화한다. 아래는 `main`의 토큰 파일과 토큰 단위로 비교한 변경 목록이다.";

function formatTable({
  heading,
  columns,
  rows,
}: {
  heading: string;
  columns: readonly string[];
  rows: readonly {
    location: TokenCollectionMode;
    path: string;
    values: readonly TokenValue[];
  }[];
}): string {
  const header = ["collection", "mode", "토큰", ...columns];
  return [
    `## ${heading}`,
    "",
    formatRow(header),
    formatRow(header.map(() => "---")),
    ...rows.map(({ location, path, values }) =>
      formatRow([
        location.collection,
        location.mode,
        formatCode(path),
        ...values.map((value) => formatCode(formatTokenValue(value))),
      ]),
    ),
  ].join("\n");
}

const formatRow = (cells: readonly string[]): string =>
  `| ${cells.join(" | ")} |`;

/** 표 칸 안의 코드 span. 칸을 나누는 `|`는 이스케이프하고, span을 끊는 백틱은 `'`로 바꾼다 */
const formatCode = (text: string): string =>
  `\`${text.replaceAll("|", "\\|").replaceAll("`", "'")}\``;

/** 0–1 채널 하나를 두 자리 대문자 16진수로 쓴다 */
const toHexByte = (channel: number): string =>
  Math.round(channel * 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
