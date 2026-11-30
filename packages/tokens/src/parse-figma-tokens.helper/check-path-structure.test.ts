// 검사 규칙 `path-structure`의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 빌드가 실제로 규칙을 어긴 토큰 폴더에서 실패하는지는 scripts/build-tokens.test.ts가 확인한다.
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
