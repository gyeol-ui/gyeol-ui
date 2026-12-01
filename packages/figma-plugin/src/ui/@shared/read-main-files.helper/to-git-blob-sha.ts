/**
 * 파일 내용의 git blob SHA(`git hash-object`와 같은 값, 소문자 hex 40자)를 계산한다. `"blob <UTF-8 바이트 수>\0" + 내용`의 SHA-1이다.
 * contents API의 디렉터리 응답에 있는 `sha`와 비교해, 내용을 받지 않고도 `main`의 파일과 바이트까지 같은지 알 수 있다.
 * Web Crypto(`crypto.subtle`)는 secure context에서만 쓸 수 있어 origin이 `null`인 플러그인 iframe에서 쓸 수 있다고 보장할 수 없다. 그래서 SHA-1을 직접 계산한다
 */
export function toGitBlobSha(content: string): string {
  const encoder = new TextEncoder();
  const body = encoder.encode(content);
  const header = encoder.encode(`blob ${body.length}\0`);
  const bytes = new Uint8Array(header.length + body.length);
  bytes.set(header);
  bytes.set(body, header.length);
  return toSha1Hex(bytes);
}

/** SHA-1(FIPS 180-4)을 계산해 소문자 hex로 쓴다. 보안이 아니라 git과 같은 값을 얻으려고 쓴다 */
function toSha1Hex(message: Uint8Array): string {
  // 메시지 뒤에 0x80, 0으로 채운 뒤 마지막 8바이트에 비트 길이를 big-endian으로 써서 64바이트 블록의 배수로 만든다
  const paddedLength = Math.ceil((message.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(message);
  padded[message.length] = 0x80;
  const view = new DataView(padded.buffer);
  const bitLength = message.length * 8;
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 2 ** 32));
  view.setUint32(paddedLength - 4, bitLength >>> 0);

  let hash: [number, number, number, number, number] = [
    0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0,
  ];
  const words = new Uint32Array(80);
  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i++) words[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 80; i++) {
      words[i] = rotateLeft({
        value:
          (words[i - 3] ?? 0) ^
          (words[i - 8] ?? 0) ^
          (words[i - 14] ?? 0) ^
          (words[i - 16] ?? 0),
        bits: 1,
      });
    }
    let [a, b, c, d, e] = hash;
    for (let i = 0; i < 80; i++) {
      const { f, k } = toRoundFunction({ round: i, b, c, d });
      const next =
        (rotateLeft({ value: a, bits: 5 }) + f + e + k + (words[i] ?? 0)) >>> 0;
      e = d;
      d = c;
      c = rotateLeft({ value: b, bits: 30 });
      b = a;
      a = next;
    }
    hash = [
      (hash[0] + a) >>> 0,
      (hash[1] + b) >>> 0,
      (hash[2] + c) >>> 0,
      (hash[3] + d) >>> 0,
      (hash[4] + e) >>> 0,
    ];
  }
  return hash.map((word) => word.toString(16).padStart(8, "0")).join("");
}

/** 라운드(0–79)마다 쓰는 논리 함수의 값 `f`와 상수 `k` */
function toRoundFunction({
  round,
  b,
  c,
  d,
}: {
  round: number;
  b: number;
  c: number;
  d: number;
}): { f: number; k: number } {
  if (round < 20) return { f: (b & c) | (~b & d), k: 0x5a827999 };
  if (round < 40) return { f: b ^ c ^ d, k: 0x6ed9eba1 };
  if (round < 60) return { f: (b & c) | (b & d) | (c & d), k: 0x8f1bbcdc };
  return { f: b ^ c ^ d, k: 0xca62c1d6 };
}

/** 32비트 값을 왼쪽으로 `bits`만큼 돌린다 */
const rotateLeft = ({ value, bits }: { value: number; bits: number }): number =>
  ((value << bits) | (value >>> (32 - bits))) >>> 0;
