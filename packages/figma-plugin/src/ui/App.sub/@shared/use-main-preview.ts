import type { FileBundle } from "@gyeol-ui/figma-export";
import { useEffect, useState } from "react";

/**
 * 검증을 통과한 파일 묶음을 PAT로 읽은 `main`과 비교한 미리보기. 토큰 명령과 아이콘 명령이 함께 쓴다.
 * - `files`가 없으면(아직 읽는 중이거나 검증에 실패했으면) `undefined`다
 * - PAT가 없으면 `needs-pat`, PAT를 읽는 중이거나 비교하는 중이면 `comparing`이다
 * - 파일이나 PAT가 바뀌면 다시 비교하고, 앞서 시작한 비교의 결과는 버린다
 *
 * `compare`는 던지지 않아야 하고, 매 렌더마다 새로 만들지 않도록 모듈 수준 함수로 넘긴다
 */
export function useMainPreview<TPreview>({
  files,
  pat,
  compare,
}: {
  files: FileBundle | undefined;
  pat: string | null | undefined;
  compare: (input: { files: FileBundle; pat: string }) => Promise<TPreview>;
}): { status: "needs-pat" } | { status: "comparing" } | TPreview | undefined {
  const [result, setResult] = useState<{
    files: FileBundle;
    pat: string;
    preview: TPreview;
  }>();

  useEffect(() => {
    let cancelled = false;
    if (files !== undefined && typeof pat === "string") {
      void compare({ files, pat }).then((preview) => {
        if (!cancelled) setResult({ files, pat, preview });
      });
    }
    return () => {
      cancelled = true;
    };
  }, [files, pat, compare]);

  if (files === undefined) return undefined;
  if (pat === null) return { status: "needs-pat" };
  if (result?.files !== files || result.pat !== pat) {
    return { status: "comparing" };
  }
  return result.preview;
}
