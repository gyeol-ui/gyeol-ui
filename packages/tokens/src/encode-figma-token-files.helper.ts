/**
 * 바이트를 base64 문자열로 바꾼다.
 * `btoa`는 문자 하나를 바이트 하나로 읽으므로, 바이트를 먼저 같은 코드의 문자로 바꾼다.
 */
export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  // String.fromCharCode에 인자를 한 번에 너무 많이 넘기면 호출 스택 한도를 넘으므로 나눠 바꾼다
  for (let start = 0; start < bytes.length; start += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(start, start + CHUNK_SIZE));
  }
  return btoa(binary);
}

/** base64 문자열을 바이트로 바꾼다. base64가 아니면 `atob`의 오류를 그대로 던진다 */
export function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}

const CHUNK_SIZE = 0x8000;
