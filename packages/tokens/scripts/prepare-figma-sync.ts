import { gunzipSync } from "node:zlib";
import {
  diffFigmaTokens,
  parseFigmaTokens,
  TokenValidationError,
  type FigmaTokenFiles,
} from "../src/index.ts";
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
 * input을 풀 수 없거나, 파일이 정확히 세 개가 아니거나, Figma 형식 검증에 실패하거나, 제목이 규칙에 맞지 않거나,
 * `main`과 비교해 바뀐 토큰이 없으면 실패한다. 실패 이유는 모두 모아 돌려준다.
 * `base`가 검증에 실패하면 input이 아니라 저장소가 잘못된 것이므로 `TokenValidationError`를 던진다.
 */
export function prepareFigmaSync({
  input,
  title,
  base,
}: {
  input: string;
  title: string;
  base: FigmaTokenFiles;
}): FigmaSyncResult {
  const errors = checkTitle(title);
  const decoded = decodeInput(input);
  if (!decoded.ok) return { ok: false, errors: [...errors, decoded.error] };
  const files = decoded.files;
  const violations = checkFigmaFormat(files);
  if (violations.length > 0) {
    return { ok: false, errors: [...errors, ...violations] };
  }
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

/** input을 base64 → gzip → JSON 순서로 풀어 파일 묶음으로 바꾼다 */
function decodeInput(
  input: string,
): { ok: true; files: FigmaTokenFiles } | { ok: false; error: string } {
  if (input.length === 0 || !BASE64_PATTERN.test(input)) {
    return { ok: false, error: "input이 base64 문자열이 아니다" };
  }
  let text: string;
  try {
    text = gunzipSync(Buffer.from(input, "base64"), {
      maxOutputLength: MAX_DECODED_BYTES,
    }).toString("utf8");
  } catch {
    return {
      ok: false,
      error: `input을 gzip으로 풀 수 없다(풀린 크기는 ${MAX_DECODED_BYTES}바이트까지 받는다)`,
    };
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: "input을 푼 내용이 JSON이 아니다" };
  }
  if (!isFileRecord(json)) {
    return {
      ok: false,
      error: "input을 푼 내용이 파일 경로 → 내용(문자열) 객체가 아니다",
    };
  }
  return { ok: true, files: json };
}

const isFileRecord = (value: unknown): value is FigmaTokenFiles =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every((content) => typeof content === "string");

/** Figma 형식 검증의 위반을 한 줄 설명으로 돌려준다. 파일이 세 개가 아닌 것도 여기서 잡힌다 */
function checkFigmaFormat(files: FigmaTokenFiles): string[] {
  try {
    parseFigmaTokens(files);
    return [];
  } catch (error) {
    if (!(error instanceof TokenValidationError)) throw error;
    return error.violations.map(
      ({ file, path, rule, detail }) =>
        `${[file, path].filter(Boolean).join(" ")} [${rule}] ${detail}`,
    );
  }
}

/** 토큰 변경의 PR 제목. `feat`(추가, 값 변경)과 `fix`만 받고, 토큰을 지우거나 이름을 바꾸면 `!`를 붙인다 */
const TITLE_PATTERN = /^(feat|fix)\(tokens\)!?: \S[^\r\n]*$/;

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

/** 풀린 input의 최대 크기. dispatch input은 전체 65,535자로 제한되므로 정상 input은 이보다 훨씬 작다. 압축 폭탄을 막는다 */
const MAX_DECODED_BYTES = 10 * 1024 * 1024;
