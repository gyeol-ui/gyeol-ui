import { describe, expect, it } from "vitest";
import { toGitBlobSha } from "./to-git-blob-sha.ts";

// 기대값은 같은 내용을 `git hash-object --stdin`에 넣어 얻었다
describe(toGitBlobSha.name, () => {
  it("빈 내용의 git blob SHA를 계산한다", () => {
    // given, when
    const sha = toGitBlobSha("");

    // then
    expect(sha).toBe("e69de29bb2d1d6434b8b29ae775ad8c2e48c5391");
  });

  it("Figma에서 내보낸 SVG의 git blob SHA가 저장소에 커밋된 같은 SVG의 SHA와 같다", () => {
    // given, when
    const sha = toGitBlobSha(
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M5 12H19" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="black"/>
</svg>
`,
    );

    // then
    expect(sha).toBe("010aed669f25743efac3bd41359cefba6b2fe051");
  });

  it("UTF-8 바이트 수로 헤더를 쓴다", () => {
    // given, when
    const sha = toGitBlobSha("한글 아이콘\n");

    // then
    expect(sha).toBe("607b97cec759088810afc5501c91c938c2695115");
  });

  it("SHA-1 블록(64바이트)을 여러 개 쓰는 내용도 계산한다", () => {
    // given, when
    const sha = toGitBlobSha("a".repeat(200));

    // then
    expect(sha).toBe("1d33d17ad3abab24046a78cf5a4abc31e69865b3");
  });
});
