import { findReferences } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * 참조 대상이 존재해야 한다. Semantic은 Primitive와 같은 Color Scheme 파일의 Semantic을 가리킬 수 있다.
 * alias와 Composed Color의 대상을 모두 검사한다. 그룹을 가리키면 토큰이 아니므로 없는 것으로 본다.
 */
export function checkReferenceExists({
  tokenFile: { file, tokens },
  targets,
}: {
  tokenFile: TokenFile;
  /** 가리킬 수 있는 토큰 경로 */
  targets: ReadonlySet<string>;
}): TokenViolation[] {
  return tokens.flatMap((token) => {
    const missing = findReferences(token).filter(
      (reference) => !targets.has(reference),
    );
    return missing.length === 0
      ? []
      : toViolation({
          file,
          token,
          rule: "reference-exists",
          detail: `참조 대상 토큰이 없다: ${missing.join(", ")}`,
        });
  });
}
