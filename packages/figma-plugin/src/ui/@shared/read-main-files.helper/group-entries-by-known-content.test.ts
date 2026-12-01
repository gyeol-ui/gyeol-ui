import { describe, expect, it } from "vitest";
import { groupEntriesByKnownContent } from "./group-entries-by-known-content.ts";

describe(groupEntriesByKnownContent.name, () => {
  it("이미 가진 내용과 git blob SHA가 같은 파일은 그 내용을 쓰고, 다르거나 가지지 않은 파일만 읽을 목록에 둔다", () => {
    // given, when
    const grouped = groupEntriesByKnownContent({
      entries: [
        // 가진 내용과 같다
        { name: "minus.svg", sha: "010aed669f25743efac3bd41359cefba6b2fe051" },
        // 가진 내용과 다르다(main에서 바뀌기 전)
        { name: "plus.svg", sha: "1d33d17ad3abab24046a78cf5a4abc31e69865b3" },
        // 가지지 않았다(Figma에서 지웠다)
        { name: "x.svg", sha: "607b97cec759088810afc5501c91c938c2695115" },
        { name: ".gitkeep", sha: "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391" },
      ],
      knownFiles: {
        "minus.svg": MINUS_SVG,
        "plus.svg": "<svg>바뀐 뒤</svg>",
        // main에 없다(Figma에서 더했다)
        "check.svg": "<svg>새 Icon</svg>",
      },
    });

    // then
    expect(grouped).toEqual({
      known: { "minus.svg": MINUS_SVG },
      unknown: ["plus.svg", "x.svg", ".gitkeep"],
    });
  });
});

/** git blob SHA가 `010aed669f25743efac3bd41359cefba6b2fe051`인 내용 */
const MINUS_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M5 12H19" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="black"/>
</svg>
`;
