import type { FileBundle } from "@gyeol-ui/figma-export";
import type { DirectoryEntry } from "./to-directory-entries.ts";
import { toGitBlobSha } from "./to-git-blob-sha.ts";

/**
 * 디렉터리의 파일을 이미 가진 내용으로 알 수 있는 것과 받아야 하는 것으로 나눈다.
 * - `known`: `knownFiles`의 내용과 git blob SHA가 같은 파일. 바이트까지 같으므로 받지 않고 그 내용을 쓴다
 * - `unknown`: SHA가 다르거나 `knownFiles`에 없는 파일의 이름. 디렉터리 순서 그대로다
 * - `knownFiles`에만 있고 디렉터리에 없는 파일은 어느 쪽에도 넣지 않는다
 */
export function groupEntriesByKnownContent({
  entries,
  knownFiles,
}: {
  entries: readonly DirectoryEntry[];
  knownFiles: FileBundle;
}): { known: Record<string, string>; unknown: string[] } {
  const known: Record<string, string> = {};
  const unknown: string[] = [];
  for (const { name, sha } of entries) {
    const content = knownFiles[name];
    if (content !== undefined && toGitBlobSha(content) === sha) {
      known[name] = content;
    } else {
      unknown.push(name);
    }
  }
  return { known, unknown };
}
