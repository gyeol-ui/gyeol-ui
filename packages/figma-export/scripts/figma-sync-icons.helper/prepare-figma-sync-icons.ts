import {
  decodeFileBundle,
  diffFigmaIcons,
  formatViolation,
  safeParseFigmaIcons,
  type FigmaIconFiles,
} from "../../src/index.ts";
import { formatSyncIconsPrBody } from "./prepare-figma-sync-icons.helper.ts";

/** {@link prepareFigmaSyncIcons}의 결과. 실패하면 PR을 만들지 않고 `errors`를 job 출력에 남긴다 */
export type FigmaSyncIconsResult =
  | { ok: true; files: FigmaIconFiles; body: string }
  | { ok: false; errors: string[] };

/**
 * `figma-sync-icons` workflow의 진입 함수. dispatch input을 풀어 검증하고, 커밋할 SVG와 PR 본문을 돌려준다.
 * - `input`: 파일 이름 → SVG 문자열 JSON 객체를 gzip으로 압축하고 base64로 바꾼 것. 플러그인이 만든다
 * - `title`: PR 제목. `(icons)` scope의 Conventional Commit(`feat`/`fix`)이어야 한다
 * - `base`: `main`의 아이콘 SVG. PR 본문은 이 묶음과 Icon 단위로 비교해 만든다
 *
 * 돌려주는 `files`는 아이콘 SVG 폴더의 새 내용 전체다. Icon 이름에 `.svg`를 붙인 파일만 담고, `.`으로 시작하는 파일은 뺀다.
 * 여기에 없는 SVG는 Figma에서 지운 Icon이므로 폴더에서 지운다.
 *
 * input을 풀 수 없거나({@link decodeFileBundle}), 아이콘 형식 검증에 실패하거나, 묶음에 Icon이 하나도 없거나,
 * 제목이 규칙에 맞지 않거나, `main`과 비교해 바뀐 Icon이 없으면 실패한다. 실패 이유는 모두 모아 돌려준다.
 * `base`가 검증에 실패하면 input이 아니라 저장소가 잘못된 것이므로 `IconValidationError`를 던진다.
 */
export async function prepareFigmaSyncIcons({
  input,
  title,
  base,
}: {
  input: string;
  title: string;
  base: FigmaIconFiles;
}): Promise<FigmaSyncIconsResult> {
  const errors = checkTitle(title);
  const decoded = await decodeFileBundle(input);
  if (!decoded.ok) {
    return {
      ok: false,
      errors: [...errors, ...decoded.violations.map(formatViolation)],
    };
  }
  const parsed = safeParseFigmaIcons(decoded.files);
  if (!parsed.ok) {
    return {
      ok: false,
      errors: [...errors, ...parsed.violations.map(formatViolation)],
    };
  }
  if (parsed.icons.length === 0) {
    // 묶음에 없는 SVG는 지우므로, 빈 묶음을 받으면 main의 Icon을 모두 지우는 PR이 열린다.
    // 플러그인이 Icon을 못 찾은 경우가 대부분이라 막는다
    return {
      ok: false,
      errors: [
        ...errors,
        "묶음에 Icon이 하나도 없다. Icon을 모두 지우려면 workflow가 아니라 PR을 직접 연다",
      ],
    };
  }
  const files = Object.fromEntries(
    parsed.icons.map(({ name, svg }) => [`${name}.svg`, svg]),
  );
  const diff = diffFigmaIcons({ before: base, after: files });
  if (diff.added.length + diff.removed.length + diff.changed.length === 0) {
    errors.push("main과 비교해 바뀐 Icon이 없다");
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, files, body: formatSyncIconsPrBody(diff) };
}

/** PR 제목이 `(icons)` scope의 Conventional Commit인지 검사해 위반 설명을 돌려준다 */
function checkTitle(title: string): string[] {
  if (TITLE_PATTERN.test(title)) return [];
  return [
    `PR 제목은 "feat(icons): 설명"이나 "fix(icons)!: 설명" 모양의 한 줄이어야 한다: ${JSON.stringify(title)}`,
  ];
}

/** 아이콘 변경의 PR 제목. `feat`(추가, 변경)과 `fix`만 받고, Icon을 지우거나 이름을 바꾸면 `!`를 붙인다 */
const TITLE_PATTERN = /^(feat|fix)\(icons\)!?: \S[^\r\n]*$/;
