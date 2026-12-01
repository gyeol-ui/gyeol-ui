import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  decodeFigmaTokenFiles,
  encodeFigmaTokenFiles,
} from "./encode-figma-token-files.ts";
import { TokenValidationError } from "./parse-figma-tokens.ts";
import { readFigmaExportFixture } from "../__test__/figma-export-fixture.ts";

// 플러그인이 encode한 dispatch input을 workflow가 decode해 같은 파일 묶음을 얻는다
describe(encodeFigmaTokenFiles.name, () => {
  it("encode한 input을 decode하면 원래 파일 묶음이 나온다", async () => {
    // given: Figma 기본 export 세 파일
    const files = await readFigmaExportFixture();

    // when
    const decoded = await decodeFigmaTokenFiles(
      await encodeFigmaTokenFiles(files),
    );

    // then
    expect(decoded).toEqual(files);
  });

  it("gzip으로 압축한 결과를 base64로 쓴다", async () => {
    // given, when
    const input = await encodeFigmaTokenFiles({ "a.json": "{}" });

    // then: gzip 헤더(1f 8b)로 시작한다
    expect(Buffer.from(input, "base64").subarray(0, 2)).toEqual(
      Buffer.from([0x1f, 0x8b]),
    );
  });
});

describe(decodeFigmaTokenFiles.name, () => {
  it("Node의 gzip으로 압축한 input도 decode한다", async () => {
    // given, when
    const files = await decodeFigmaTokenFiles(
      toInput(gzipSync('{"Primitive/default.tokens.json":"{}"}')),
    );

    // then
    expect(files).toEqual({ "Primitive/default.tokens.json": "{}" });
  });

  it.each([
    { name: "base64가 아니면", input: "한글", detail: "base64가 아니다" },
    {
      name: "gzip이 아니면",
      input: toInput(Buffer.from("{}")),
      detail: "gzip으로 압축한 내용이 아니다",
    },
    {
      name: "압축을 푼 내용이 JSON이 아니면",
      input: toInput(gzipSync("<<<<<<< HEAD")),
      detail: "압축을 푼 내용이 JSON이 아니다",
    },
    {
      name: "압축을 푼 내용이 객체가 아니면",
      input: toInput(gzipSync('["a.json"]')),
      detail: "압축을 푼 내용이 파일 경로 → 파일 내용(문자열) 객체가 아니다",
    },
    {
      name: "파일 내용이 문자열이 아니면",
      input: toInput(gzipSync('{"a.json":{}}')),
      detail: "압축을 푼 내용이 파일 경로 → 파일 내용(문자열) 객체가 아니다",
    },
  ])("$name token-input 위반으로 실패한다", async ({ input, detail }) => {
    // given, when
    const decoding = decodeFigmaTokenFiles(input);

    // then
    await expect(decoding).rejects.toBeInstanceOf(TokenValidationError);
    await expect(decoding).rejects.toMatchObject({
      violations: [{ file: "", path: "", rule: "token-input", detail }],
    });
  });
});

function toInput(bytes: Buffer): string {
  return bytes.toString("base64");
}
