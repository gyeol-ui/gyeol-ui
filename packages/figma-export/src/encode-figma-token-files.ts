import { fromBase64, toBase64 } from "./encode-figma-token-files.helper.ts";
import { isObject } from "./read-figma-export.ts";
import {
  TokenValidationError,
  type FigmaTokenFiles,
} from "./parse-figma-tokens.ts";

/**
 * 파일 묶음을 `figma-sync` workflow의 dispatch input 문자열로 바꾼다.
 * 묶음을 JSON 객체 하나(경로 → 파일 내용)로 쓰고, gzip으로 압축한 뒤 base64로 바꾼다.
 * 플러그인이 보내고, workflow가 {@link decodeFigmaTokenFiles}로 되돌린다.
 */
export async function encodeFigmaTokenFiles(
  files: FigmaTokenFiles,
): Promise<string> {
  const compressed = new Blob([JSON.stringify(files)])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  return toBase64(new Uint8Array(await new Response(compressed).arrayBuffer()));
}

/**
 * {@link encodeFigmaTokenFiles}가 만든 문자열을 파일 묶음으로 되돌린다.
 * 파일 구성과 내용은 검사하지 않는다. 돌려받은 묶음을 `parseFigmaTokens`로 검사한다.
 * - base64가 아니거나, gzip이 아니거나, 풀어 낸 내용이 경로 → 문자열 객체가 아니면 `token-input` 위반으로 `TokenValidationError`를 던진다
 */
export async function decodeFigmaTokenFiles(
  input: string,
): Promise<FigmaTokenFiles> {
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = fromBase64(input);
  } catch {
    throw toInputError("base64가 아니다");
  }
  let text: string;
  try {
    const decompressed = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream("gzip"));
    text = await new Response(decompressed).text();
  } catch {
    throw toInputError("gzip으로 압축한 내용이 아니다");
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw toInputError("압축을 푼 내용이 JSON이 아니다");
  }
  if (!isFigmaTokenFiles(json)) {
    throw toInputError(
      "압축을 푼 내용이 파일 경로 → 파일 내용(문자열) 객체가 아니다",
    );
  }
  return json;
}

const isFigmaTokenFiles = (value: unknown): value is FigmaTokenFiles =>
  isObject(value) &&
  Object.values(value).every((content) => typeof content === "string");

/** input 자체가 깨졌다는 위반 하나를 담은 오류. 파일이 아니라 input 전체의 위반이라 파일과 토큰 경로가 비어 있다 */
const toInputError = (detail: string): TokenValidationError =>
  new TokenValidationError([
    { file: "", path: "", rule: "token-input", detail },
  ]);
