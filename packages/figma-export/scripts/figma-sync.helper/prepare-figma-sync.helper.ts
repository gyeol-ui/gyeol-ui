import type {
  FigmaTokenDiff,
  TokenLocation,
  TokenValue,
} from "../../src/diff-figma-tokens.ts";

/**
 * 토큰 단위 변경 목록을 동기화 PR 본문(Markdown)으로 쓴다.
 * 추가, 삭제, 값 변경을 표 하나씩으로 나누고, 비어 있는 표는 쓰지 않는다.
 */
export function formatSyncPrBody(diff: FigmaTokenDiff): string {
  const sections = [
    formatTable({
      heading: "추가",
      columns: ["값"],
      rows: diff.added.map(({ value, ...location }) => ({
        ...location,
        values: [value],
      })),
    }),
    formatTable({
      heading: "삭제",
      columns: ["지우기 전 값"],
      rows: diff.removed.map(({ value, ...location }) => ({
        ...location,
        values: [value],
      })),
    }),
    formatTable({
      heading: "값 변경",
      columns: ["전", "후"],
      rows: diff.changed.map(({ before, after, ...location }) => ({
        ...location,
        values: [before, after],
      })),
    }),
  ].filter((section) => section !== undefined);
  return [INTRO, ...sections].join("\n\n") + "\n";
}

/** 토큰 하나가 한 줄인 표를 쓴다. 줄이 없으면 undefined다 */
function formatTable({
  heading,
  columns,
  rows,
}: {
  heading: string;
  columns: readonly string[];
  rows: readonly (TokenLocation & { values: readonly TokenValue[] })[];
}): string | undefined {
  if (rows.length === 0) return undefined;
  const header = ["collection", "mode", "토큰", ...columns];
  return [
    `## ${heading} (${rows.length})`,
    "",
    formatRow(header),
    formatRow(header.map(() => "---")),
    ...rows.map(({ collection, mode, path, values }) =>
      formatRow([
        collection,
        mode,
        formatCode(path),
        ...values.map((value) => formatCode(formatTokenValue(value))),
      ]),
    ),
  ].join("\n");
}

/**
 * 비교에 쓰는 토큰의 의미를 PR 본문에 쓸 짧은 문자열로 쓴다.
 * - alias는 참조 문자열(`{color.gray.900}`), Composed Color는 참조와 불투명도(`{color.white} 90%`)다
 * - 색은 `#RRGGBB`이고, 불투명하지 않으면 alpha를 붙인 `#RRGGBBAA`다
 * - duration은 `100ms`, easing과 string은 값 그대로다
 * - Text Style은 필드마다 참조(`fontSize: {font.size.md}, …`)이고, Effect Style은 겹마다 그렇게 쓴 것을 ` / `로 잇는다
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
    case "duration":
      return `${value.ms}ms`;
    case "easing":
    case "string":
      return value.value;
    case "typography":
      return formatFieldReferences(value.fields);
    case "shadow":
      return value.layers.map(formatFieldReferences).join(" / ");
    default:
      return JSON.stringify(value.value);
  }
}

/** 필드 이름 → 참조 대상을 `필드: {대상}`으로 쉼표로 잇는다 */
const formatFieldReferences = (
  fields: Readonly<Record<string, string | undefined>>,
): string =>
  Object.entries(fields)
    .map(([field, target]) => `${field}: {${target}}`)
    .join(", ");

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

const INTRO =
  "Figma Variables를 `figma-sync` workflow로 동기화한다. 아래는 `main`의 토큰 파일과 토큰 단위로 비교한 변경 목록이다.";
