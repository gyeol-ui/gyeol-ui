import { describe, expect, it } from "vitest";
import { fromBase64, toBase64 } from "./encode-figma-token-files.helper.ts";

describe(toBase64.name, () => {
  it("바이트를 base64 문자열로 바꾼다", () => {
    // given, when
    const text = toBase64(new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 0xff]));

    // then
    expect(text).toBe("H4sIAP8=");
  });

  it("빈 바이트는 빈 문자열이 된다", () => {
    // given, when
    const text = toBase64(new Uint8Array([]));

    // then
    expect(text).toBe("");
  });

  it("한 번에 바꾸는 크기(32KiB)보다 긴 바이트도 끊김 없이 바꾼다", () => {
    // given: 0x00이 3바이트면 base64로 "AAAA"다
    const bytes = new Uint8Array(3 * 20_000);

    // when
    const text = toBase64(bytes);

    // then
    expect(text).toBe("AAAA".repeat(20_000));
  });
});

describe(fromBase64.name, () => {
  it("base64 문자열을 바이트로 바꾼다", () => {
    // given, when
    const bytes = fromBase64("H4sIAP8=");

    // then
    expect([...bytes]).toEqual([0x1f, 0x8b, 0x08, 0x00, 0xff]);
  });

  it("base64가 아니면 실패한다", () => {
    // given, when, then
    expect(() => fromBase64("한글")).toThrow();
  });
});
