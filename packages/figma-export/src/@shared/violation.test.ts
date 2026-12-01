import { describe, expect, it } from "vitest";
import { formatViolation } from "./violation.ts";

describe(formatViolation.name, () => {
  it("토큰 하나의 위반은 파일, 토큰 경로, 규칙, 설명을 한 줄로 쓴다", () => {
    // given, when
    const line = formatViolation({
      file: "Semantic/light.tokens.json",
      path: "ring-offset",
      rule: "reference-exists",
      detail: "참조 대상 토큰이 없다: color.white",
    });

    // then
    expect(line).toBe(
      "Semantic/light.tokens.json ring-offset [reference-exists] 참조 대상 토큰이 없다: color.white",
    );
  });

  it("토큰 경로가 없는 토큰 파일의 위반은 파일, 규칙, 설명만 쓴다", () => {
    // given, when
    const line = formatViolation({
      file: "Semantic/dark.tokens.json",
      rule: "token-files",
      detail: "파일이 없다",
    });

    // then
    expect(line).toBe("Semantic/dark.tokens.json [token-files] 파일이 없다");
  });

  it("아이콘 위반은 파일, 규칙, 설명을 쓴다", () => {
    // given, when
    const line = formatViolation({
      file: "chevron-down.svg",
      rule: "icon-color",
      detail: "fill과 stroke에 쓰는 색은 하나여야 한다: #000, #fff",
    });

    // then
    expect(line).toBe(
      "chevron-down.svg [icon-color] fill과 stroke에 쓰는 색은 하나여야 한다: #000, #fff",
    );
  });

  it("input 위반은 규칙과 설명만 쓴다", () => {
    // given, when
    const line = formatViolation({
      rule: "dispatch-input",
      detail: "base64가 아니다",
    });

    // then
    expect(line).toBe("[dispatch-input] base64가 아니다");
  });
});
