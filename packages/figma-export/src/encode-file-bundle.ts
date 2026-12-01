import { fromBase64, toBase64 } from "./encode-file-bundle.helper.ts";
import { isObject } from "./read-figma-export.ts";
import type { Violation } from "./@shared/violation.ts";

/** 파일 묶음. 폴더 기준 파일 경로 → 파일 내용(문자열). 토큰 파일과 아이콘 SVG가 같은 모양을 쓴다 */
export type FileBundle = Readonly<Record<string, string>>;

/**
 * 파일 묶음을 동기화 workflow의 dispatch input 문자열로 바꾼다.
 * 묶음을 JSON 객체 하나(경로 → 파일 내용)로 쓰고, gzip으로 압축한 뒤 base64로 바꾼다.
 * 플러그인이 보내고, workflow가 {@link decodeFileBundle}로 되돌린다.
 */
export async function encodeFileBundle(files: FileBundle): Promise<string> {
  const compressed = new Blob([JSON.stringify(files)])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  return toBase64(new Uint8Array(await new Response(compressed).arrayBuffer()));
}

/** {@link decodeFileBundle}의 결과 */
export type FileBundleDecodeResult =
  { ok: true; files: FileBundle } | { ok: false; violations: Violation[] };

/**
 * {@link encodeFileBundle}이 만든 문자열을 파일 묶음으로 되돌린다. 위반은 던지지 않고 결과로 돌려준다.
 * 파일 구성과 내용은 검사하지 않는다. 돌려받은 묶음은 그 묶음의 검증 함수(예: `safeParseFigmaTokens`)로 검사한다.
 * - base64가 아니거나, gzip이 아니거나, 풀어 낸 내용이 경로 → 문자열 객체가 아니면 `dispatch-input` 위반 하나를 돌려준다
 */
export async function decodeFileBundle(
  input: string,
): Promise<FileBundleDecodeResult> {
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = fromBase64(input);
  } catch {
    return toInputFailure("base64가 아니다");
  }
  let text: string;
  try {
    const decompressed = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream("gzip"));
    text = await new Response(decompressed).text();
  } catch {
    return toInputFailure("gzip으로 압축한 내용이 아니다");
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return toInputFailure("압축을 푼 내용이 JSON이 아니다");
  }
  if (!isFileBundle(json)) {
    return toInputFailure(
      "압축을 푼 내용이 파일 경로 → 파일 내용(문자열) 객체가 아니다",
    );
  }
  return { ok: true, files: json };
}

const isFileBundle = (value: unknown): value is FileBundle =>
  isObject(value) &&
  Object.values(value).every((content) => typeof content === "string");

/** input 자체가 깨졌다는 위반 하나를 담은 실패. 파일이 아니라 input 전체의 위반이라 파일과 경로가 비어 있다 */
const toInputFailure = (
  detail: string,
): Extract<FileBundleDecodeResult, { ok: false }> => ({
  ok: false,
  violations: [{ file: "", path: "", rule: "dispatch-input", detail }],
});
