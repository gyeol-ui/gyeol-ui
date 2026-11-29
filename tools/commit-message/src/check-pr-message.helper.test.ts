import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkPrMessage } from "./check-pr-message.helper.ts";

describe(checkPrMessage.name, () => {
  it("줄 맨 앞의 중첩 괄호는 코드 블록 안이라도 파싱 실패로 본문의 줄 번호와 함께 알린다", () => {
    // given, when
    const problems = checkPrMessage({
      title: "feat(tailwind): 테마를 만든다",
      number: 41,
      body: "설명\n\n```text\ncompile(a(b))\n```",
    });

    // then
    expect(problems).toEqual([{ kind: "unparsable", bodyLine: 4 }]);
  });

  it("#41의 실제 본문은 compile(…) 줄에서 파싱에 실패한다", () => {
    // given
    const body = readFileSync(
      new URL("fixtures/pr-41-body.md", import.meta.url),
      "utf8",
    );

    // when
    const problems = checkPrMessage({
      title: "feat(tailwind): dark:를 data-color-scheme과 같은 조건에서 켠다",
      number: 41,
      body,
    });

    // then
    expect(problems).toEqual([{ kind: "unparsable", bodyLine: 38 }]);
  });

  it("제목에 !가 없는데 본문에 BREAKING CHANGE 줄이 있으면 알린다", () => {
    // given, when
    const problems = checkPrMessage({
      title: "feat(tokens): 이름을 바꾼다",
      number: 1,
      body: "설명\n\nBREAKING CHANGE: 토큰 이름을 바꿨다",
    });

    // then
    expect(problems).toEqual([{ kind: "breaking-change-without-bang" }]);
  });

  it("BREAKING CHANGE 줄 뒤에 문단이 더 있어도 breaking으로 본다", () => {
    // given, when
    const problems = checkPrMessage({
      title: "feat(tokens): 이름을 바꾼다",
      number: 1,
      body: "설명\n\nBREAKING CHANGE: 토큰 이름을 바꿨다\n\n## Test plan",
    });

    // then
    expect(problems).toEqual([{ kind: "breaking-change-without-bang" }]);
  });

  it("BREAKING-CHANGE 줄도 breaking으로 본다", () => {
    // given, when
    const problems = checkPrMessage({
      title: "fix: 고친다",
      number: 1,
      body: "BREAKING-CHANGE: 동작이 바뀐다",
    });

    // then
    expect(problems).toEqual([{ kind: "breaking-change-without-bang" }]);
  });

  it("제목에 !가 있으면 본문의 BREAKING CHANGE 줄을 허용한다", () => {
    // given, when
    const problems = checkPrMessage({
      title: "feat(tokens)!: 이름을 바꾼다",
      number: 1,
      body: "설명\n\nBREAKING CHANGE: 토큰 이름을 바꿨다",
    });

    // then
    expect(problems).toEqual([]);
  });

  it("일반 본문, 들여쓰거나 목록으로 쓴 괄호 줄, Closes footer는 통과한다", () => {
    // given, when
    const problems = checkPrMessage({
      title: "ci: 워크플로를 만든다",
      number: 60,
      body: "## Summary\n\n- compile(a(b))\n  compile(a(b))\n\nCloses #57\r\n",
    });

    // then
    expect(problems).toEqual([]);
  });

  it("BEGIN_COMMIT_OVERRIDE가 있으면 release-please처럼 그 안의 메시지만 검사한다", () => {
    // given, when
    const problems = checkPrMessage({
      title: "feat(tailwind): 테마를 만든다",
      number: 41,
      body: "compile(a(b))\n\nBEGIN_COMMIT_OVERRIDE\nfeat(tailwind): 테마를 만든다 (#41)\nEND_COMMIT_OVERRIDE\n",
    });

    // then
    expect(problems).toEqual([]);
  });

  it("BEGIN_COMMIT_OVERRIDE 안의 메시지가 파싱에 실패하면 알린다", () => {
    // given, when
    const problems = checkPrMessage({
      title: "feat(tailwind): 테마를 만든다",
      number: 41,
      body: "BEGIN_COMMIT_OVERRIDE\nfeat(tailwind): 테마를 만든다\n\ncompile(a(b))\nEND_COMMIT_OVERRIDE",
    });

    // then
    expect(problems).toEqual([{ kind: "unparsable-override" }]);
  });

  it("제목에서 파싱에 실패하면 본문 줄 번호 대신 제목이라고 알린다", () => {
    // given, when
    const problems = checkPrMessage({
      title: "feat(a(b)): 만든다",
      number: 1,
      body: "설명",
    });

    // then
    expect(problems).toEqual([{ kind: "unparsable-title" }]);
  });
});
