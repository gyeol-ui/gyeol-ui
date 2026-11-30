// 검사 규칙 `path-structure`. parse-figma-tokens.ts가 쓰는 순수 함수이고, 입력과 출력은 check-path-structure.test.ts에서 볼 수 있다.
import { type TokenFile, toViolation, type Violation } from "./rule.ts";

/**
 * 경로 단계 수를 검사한다. 경로는 최대 3단계이고, 그룹은 collection마다 정한 단계까지만 둔다.
 * - Primitive: 범주 / (그룹) / 이름. 2–3단계 (`spacing.4`, `color.gray.900`)
 * - Semantic: (그룹) / 이름. 1–2단계 (`bg-surface`, `alpha.90`)
 */
export function checkPathStructure({
  tokenFile: { file, tokens },
  minDepth,
  maxDepth,
  shape,
}: {
  tokenFile: TokenFile;
  minDepth: number;
  maxDepth: number;
  /** 오류 메시지에 쓰는 경로 모양. 예: `범주/(그룹)/이름` */
  shape: string;
}): Violation[] {
  return tokens.flatMap((token) =>
    token.path.length >= minDepth && token.path.length <= maxDepth
      ? []
      : toViolation({
          file,
          token,
          rule: "path-structure",
          detail: `경로는 ${shape}(${minDepth}–${maxDepth}단계)여야 한다. 지금은 ${token.path.length}단계다`,
        }),
  );
}
