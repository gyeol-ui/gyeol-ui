// 검사 규칙 `token-files`. parse-figma-tokens.ts가 쓰는 순수 함수이고, 입력과 출력은 check-token-files.test.ts에서 볼 수 있다.
import { type Violation } from "./rule.ts";

/**
 * 토큰 파일이 정확히 `expected`의 파일들인지 검사한다. 빠진 파일과 더 있는 파일을 모두 알린다.
 * 다른 collection이나 mode를 내보낸 파일이 섞이지 않게 하려는 것이다.
 */
export function checkTokenFiles({
  files,
  expected,
}: {
  /** 있는 파일의 토큰 폴더 기준 경로 */
  files: readonly string[];
  expected: readonly string[];
}): Violation[] {
  const rule = "token-files";
  const allowed = expected.join(", ");
  return [
    ...expected
      .filter((file) => !files.includes(file))
      .map(
        (file) => ({ file, path: "", rule, detail: "파일이 없다" }) as const,
      ),
    ...files
      .filter((file) => !expected.includes(file))
      .map(
        (file) =>
          ({
            file,
            path: "",
            rule,
            detail: `토큰 폴더에는 ${allowed}만 둔다`,
          }) as const,
      ),
  ];
}
