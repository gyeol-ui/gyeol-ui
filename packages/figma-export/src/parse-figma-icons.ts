import { formatViolation, type Violation } from "./@shared/violation.ts";
import type { FileBundle } from "./@shared/file-bundle.type.ts";
import { checkIconName } from "./parse-figma-icons.helper/check-icon-name.ts";
import { checkIconColor } from "./parse-figma-icons.helper/check-icon-color.ts";
import { checkIconElement } from "./parse-figma-icons.helper/check-icon-element.ts";
import { checkIconNameUnique } from "./parse-figma-icons.helper/check-icon-name-unique.ts";
import { checkIconSize } from "./parse-figma-icons.helper/check-icon-size.ts";
import { toIconName } from "./parse-figma-icons.helper/to-icon-name.ts";
import { parseIconSvg } from "./parse-figma-icons.helper/parse-icon-svg.ts";

/** 아이콘 SVG 폴더 기준 파일 경로 → SVG 문자열. 예: `{ "chevron-down.svg": "<svg …" }` */
export type FigmaIconFiles = FileBundle;

/** 검증을 통과한 Icon 하나 */
export interface FigmaIcon {
  /** 파일 이름에서 `.svg`를 뗀 Icon 이름. 예: `chevron-down` */
  name: string;
  /** Figma에서 내보낸 SVG 문자열 그대로 */
  svg: string;
}

/** 아이콘 SVG가 규칙을 어겼을 때 던지는 오류. 위반을 모두 담는다 */
export class IconValidationError extends Error {
  readonly violations: readonly Violation[];

  constructor(violations: readonly Violation[]) {
    super(
      [
        `아이콘 SVG가 규칙을 ${violations.length}곳에서 어겼다.`,
        ...violations.map((violation) => `  ${formatViolation(violation)}`),
      ].join("\n"),
    );
    this.name = "IconValidationError";
    this.violations = violations;
  }
}

/** {@link safeParseFigmaIcons}의 결과 */
export type FigmaIconsParseResult =
  { ok: true; icons: FigmaIcon[] } | { ok: false; violations: Violation[] };

/**
 * 아이콘 SVG 묶음의 검사 규칙을 모두 검사하고, Icon을 이름 순으로 돌려준다.
 * 검사는 {@link safeParseFigmaIcons}와 같다. 위반이 있으면 모두 담은 `IconValidationError`를 던진다.
 * 검증 실패가 곧 멈춰야 할 상황인 곳(icons 빌드, 저장소의 파일 비교)에서 쓴다.
 */
export function parseFigmaIcons(files: FigmaIconFiles): FigmaIcon[] {
  const result = safeParseFigmaIcons(files);
  if (!result.ok) throw new IconValidationError(result.violations);
  return result.icons;
}

/**
 * {@link parseFigmaIcons}와 같은 검사를 하고, 위반을 던지지 않고 결과로 돌려준다.
 * 실패를 사용자에게 보여 주는 경계(플러그인 화면, workflow 진입)에서 쓴다.
 */
export function safeParseFigmaIcons(
  files: FigmaIconFiles,
): FigmaIconsParseResult {
  const entries = Object.entries(files)
    .filter(([file]) => !isHiddenFile(file))
    .toSorted(([a], [b]) => compareText({ a, b }));
  const nameViolations = entries.flatMap(([file]) => checkIconName(file));
  const violations = [
    ...nameViolations,
    ...checkIconNameUnique(
      entries
        .map(([file]) => file)
        .filter((file) => !nameViolations.some((v) => v.file === file)),
    ),
    ...entries.flatMap(([file, svg]) => checkIconSvg({ file, svg })),
  ].toSorted((a, b) => compareText({ a: a.file, b: b.file }));
  if (violations.length > 0) return { ok: false, violations };
  const icons = entries.map(([file, svg]) => ({
    name: toIconName(file),
    svg,
  }));
  return { ok: true, icons };
}

/** SVG 내용의 규칙을 검사한다. 읽지 못한 SVG는 그 위반만 돌려준다 */
function checkIconSvg({
  file,
  svg,
}: {
  file: string;
  svg: string;
}): Violation[] {
  const parsed = parseIconSvg({ file, svg });
  if (!parsed.ok) return [parsed.violation];
  return [
    ...checkIconSize(parsed.icon),
    ...checkIconElement(parsed.icon),
    ...checkIconColor(parsed.icon),
  ];
}

/** 마지막 경로 칸이 `.`으로 시작하는 파일(`.DS_Store`, `.gitkeep` 등)은 Icon으로 보지 않는다 */
const isHiddenFile = (file: string): boolean =>
  (file.split("/").at(-1) ?? "").startsWith(".");

/** locale에 상관없이 UTF-16 코드 순서로 비교한다. 플러그인과 Node에서 순서가 같게 하려는 것이다 */
const compareText = ({ a, b }: { a: string; b: string }): number =>
  a < b ? -1 : a > b ? 1 : 0;
