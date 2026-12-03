// src/index.ts는 아이콘 검증(SVGO)까지 다시 내보낸다. figma-sync.ts는 의존성 없이 돌아야 하므로(ADR-0008) 토큰 모듈을 직접 import한다
import { formatViolation } from "../../src/@shared/violation.ts";
import { diffFigmaTokens } from "../../src/diff-figma-tokens.ts";
import { decodeFileBundle } from "../../src/encode-file-bundle.ts";
import {
  safeParseFigmaTokens,
  type FigmaTokenFiles,
} from "../../src/parse-figma-tokens.ts";
import { formatSyncPrBody } from "./prepare-figma-sync.helper.ts";

/** {@link prepareFigmaSync}의 결과. 실패하면 PR을 만들지 않고 `errors`를 job 출력에 남긴다 */
export type FigmaSyncResult =
  | { ok: true; files: FigmaTokenFiles; body: string }
  | { ok: false; errors: string[] };

/**
 * `figma-sync` workflow의 진입 함수. dispatch input을 풀어 검증하고, 커밋할 파일과 PR 본문을 돌려준다.
 * - `input`: 파일 경로 → 내용(문자열) JSON 객체를 gzip으로 압축하고 base64로 바꾼 것. 플러그인이 만든다
 * - `title`: PR 제목. `(tokens)` scope의 Conventional Commit(`feat`/`fix`)이어야 한다
 * - `base`: `main`의 토큰 파일. PR 본문은 이 파일과 토큰 단위로 비교해 만든다
 *
 * input을 풀 수 없거나({@link decodeFileBundle}), 파일이 토큰 파일 세 개와 (있으면) Style 파일이 아니거나, Figma 형식 검증에 실패하거나, 제목이 규칙에 맞지 않거나,
 * `main`과 비교해 바뀐 토큰이 없으면 실패한다. 실패 이유는 모두 모아 돌려준다.
 * `base`가 검증에 실패하면 input이 아니라 저장소가 잘못된 것이므로 `TokenValidationError`를 던진다.
 */
export async function prepareFigmaSync({
  input,
  title,
  base,
}: {
  input: string;
  title: string;
  base: FigmaTokenFiles;
}): Promise<FigmaSyncResult> {
  const errors = checkTitle(title);
  const decoded = await decodeFileBundle(input);
  if (!decoded.ok) {
    return {
      ok: false,
      errors: [...errors, ...decoded.violations.map(formatViolation)],
    };
  }
  const parsed = safeParseFigmaTokens(decoded.files);
  if (!parsed.ok) {
    return {
      ok: false,
      errors: [...errors, ...parsed.violations.map(formatViolation)],
    };
  }
  const { files } = decoded;
  const diff = diffFigmaTokens({ before: base, after: files });
  if (diff.added.length + diff.removed.length + diff.changed.length === 0) {
    errors.push("main과 비교해 바뀐 토큰이 없다");
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, files, body: formatSyncPrBody(diff) };
}

/** PR 제목이 `(tokens)` scope의 Conventional Commit인지 검사해 위반 설명을 돌려준다 */
function checkTitle(title: string): string[] {
  if (TITLE_PATTERN.test(title)) return [];
  return [
    `PR 제목은 "feat(tokens): 설명"이나 "fix(tokens)!: 설명" 모양의 한 줄이어야 한다: ${JSON.stringify(title)}`,
  ];
}

/** 토큰 변경의 PR 제목. `feat`(추가, 값 변경)과 `fix`만 받고, 토큰을 지우거나 이름을 바꾸면 `!`를 붙인다 */
const TITLE_PATTERN = /^(feat|fix)\(tokens\)!?: \S[^\r\n]*$/;
