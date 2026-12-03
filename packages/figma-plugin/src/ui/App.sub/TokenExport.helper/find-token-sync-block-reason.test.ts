import { describe, expect, it } from "vitest";
import { findTokenSyncBlockReason } from "./find-token-sync-block-reason.ts";

describe(findTokenSyncBlockReason.name, () => {
  it("main과 다른 토큰이 있으면 막지 않는다", () => {
    // given, when
    const reason = findTokenSyncBlockReason({
      status: "changed",
      files: {},
      diff: {
        added: [],
        removed: [],
        changed: [
          {
            collection: "Primitive",
            mode: "default",
            path: "spacing.1",
            before: { kind: "number", value: 2 },
            after: { kind: "number", value: 4 },
          },
        ],
      },
    });

    // then
    expect(reason).toBeUndefined();
  });

  it.each([
    [{ status: "unchanged" }, "main과 다른 토큰이 없다."],
    [
      {
        status: "invalid",
        violations: [
          {
            file: "Semantic/light.tokens.json",
            path: "bg-surface",
            rule: "semantic-alias",
            detail: "실제 값이다",
          },
        ],
      },
      "규칙 위반을 Figma에서 고친 뒤 다시 읽는다.",
    ],
    [
      {
        status: "main-unavailable",
        reason: "GitHub에 연결하지 못했다(Failed to fetch).",
      },
      "main과 비교하지 못했다.",
    ],
    [
      {
        status: "failed",
        problems: ["Component collection은 내보내지 않는다"],
      },
      "Variables나 Style을 내보낼 수 없다.",
    ],
    [{ status: "reading" }, "Variables와 Style을 읽는 중이다."],
    [{ status: "needs-pat" }, "PAT를 먼저 저장한다."],
    [{ status: "comparing" }, "main과 비교하는 중이다."],
  ] as const)("%o 상태면 막고 이유를 돌려준다", (state, expected) => {
    // given, when
    const reason = findTokenSyncBlockReason(state);

    // then
    expect(reason).toBe(expected);
  });
});
