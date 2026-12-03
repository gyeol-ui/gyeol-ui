import { describe, expect, it } from "vitest";
import { toTokenReference } from "./to-token-reference.ts";

describe(toTokenReference.name, () => {
  it("변수 이름의 /를 .로 바꿔 중괄호로 감싼다", () => {
    // given, when
    const reference = toTokenReference("alpha/90");

    // then
    expect(reference).toBe("{alpha.90}");
  });
});
