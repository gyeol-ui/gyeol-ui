import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findPrMessageProblems } from "./find-pr-message-problems.ts";

describe(findPrMessageProblems.name, () => {
  it("줄 맨 앞의 중첩 괄호는 파싱 실패로 본문의 줄 번호와 함께 알린다", () => {
    const problems = findPrMessageProblems({
      title: "feat(tailwind): 테마를 만든다",
      number: 41,
      body: "설명\n\n```text\ncompile(a(b))\n```",
    });

    expect(problems).toEqual([{ kind: "unparsable", bodyLine: 4 }]);
  });

  it("제목에 !가 없는데 본문에 breaking footer가 있으면 알린다", () => {
    const body = "설명\n\nBREAKING CHANGE: 토큰 이름을 바꿨다";

    expect(
      findPrMessageProblems({
        title: "feat(tokens): 이름을 바꾼다",
        number: 1,
        body,
      }),
    ).toEqual([{ kind: "breaking-footer-without-bang" }]);
    expect(
      findPrMessageProblems({
        title: "feat(tokens)!: 이름을 바꾼다",
        number: 1,
        body,
      }),
    ).toEqual([]);
  });

  it("BREAKING-CHANGE footer도 breaking으로 본다", () => {
    expect(
      findPrMessageProblems({
        title: "fix: 고친다",
        number: 1,
        body: "BREAKING-CHANGE: 동작이 바뀐다",
      }),
    ).toEqual([{ kind: "breaking-footer-without-bang" }]);
  });

  it("#41의 실제 본문은 compile(…) 줄에서 파싱에 실패한다", () => {
    const body = readFileSync(
      new URL("fixtures/pr-41-body.md", import.meta.url),
      "utf8",
    );

    expect(
      findPrMessageProblems({
        title: "feat(tailwind): dark:를 data-color-scheme과 같은 조건에서 켠다",
        number: 41,
        body,
      }),
    ).toEqual([{ kind: "unparsable", bodyLine: 38 }]);
  });

  it("일반 본문, 들여쓴 줄, Closes footer는 통과한다", () => {
    expect(
      findPrMessageProblems({
        title: "ci: 워크플로를 만든다",
        number: 60,
        body: "## Summary\n\n- compile(a(b))\n  compile(a(b))\n\nCloses #57\r\n",
      }),
    ).toEqual([]);
  });
});
