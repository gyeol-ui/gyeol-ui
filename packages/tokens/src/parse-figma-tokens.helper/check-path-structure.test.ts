import { describe, expect, it } from "vitest";
import { checkPathStructure } from "./check-path-structure.ts";
import { toToken } from "../__test__/token-fixture.ts";

describe(checkPathStructure.name, () => {
  it("단계 수가 minDepth–maxDepth 밖인 경로를 알린다", () => {
    // given, when: Semantic은 (그룹)/이름, 1–2단계
    const violations = checkPathStructure({
      tokenFile: {
        file: "Semantic/light.tokens.json",
        tokens: [
          toToken({ path: "bg-surface", value: "{color.white}" }),
          toToken({ path: "alpha.90", value: "{color.white}" }),
          toToken({ path: "alpha.surface.90", value: "{color.white}" }),
        ],
      },
      minDepth: 1,
      maxDepth: 2,
      shape: "(그룹)/이름",
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "alpha.surface.90",
        rule: "path-structure",
        detail: "경로는 (그룹)/이름(1–2단계)여야 한다. 지금은 3단계다",
      },
    ]);
  });
});
