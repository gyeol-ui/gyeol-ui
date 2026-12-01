import { describe, expect, it } from "vitest";
import { findIconSyncBlockReason } from "./find-icon-sync-block-reason.ts";

describe(findIconSyncBlockReason.name, () => {
  it("main과 다른 Icon이 있으면 막지 않는다", () => {
    // given, when
    const reason = findIconSyncBlockReason({
      status: "changed",
      files: {},
      diff: { added: [], removed: [], changed: [] },
    });

    // then
    expect(reason).toBeUndefined();
  });

  it("main과 같으면 바뀐 Icon이 없다고 막는다", () => {
    // given, when
    const reason = findIconSyncBlockReason({ status: "unchanged" });

    // then
    expect(reason).toBe("main과 다른 Icon이 없다.");
  });

  it("규칙 위반이 있으면 Figma에서 고치라고 막는다", () => {
    // given, when
    const reason = findIconSyncBlockReason({
      status: "invalid",
      violations: [],
    });

    // then
    expect(reason).toBe("규칙 위반을 Figma에서 고친 뒤 다시 읽는다.");
  });

  it("PAT가 없으면 main을 읽을 수 없어 PAT를 먼저 저장하라고 막는다", () => {
    // given, when
    const reason = findIconSyncBlockReason({ status: "needs-pat" });

    // then
    expect(reason).toBe("PAT를 먼저 저장한다.");
  });
});
