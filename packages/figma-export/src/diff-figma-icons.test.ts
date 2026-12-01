import { describe, expect, it } from "vitest";
import { diffFigmaIcons, IconValidationError } from "./index.ts";
import { readIconExportFixture } from "../__test__/icon-export-fixture.ts";

describe(diffFigmaIcons.name, () => {
  it("같은 묶음 두 개를 넣으면 빈 결과를 돌려준다", async () => {
    // given
    const files = await readIconExportFixture();

    // when
    const diff = diffFigmaIcons({ before: files, after: files });

    // then
    expect(diff).toEqual({ added: [], removed: [], changed: [] });
  });

  it("속성 순서나 float 오차만 다르면 변경이 아니다", async () => {
    // given: 속성 순서가 바뀌고, 좌표가 32비트 float 오차를 담아 나왔다
    const before = await readIconExportFixture();
    const after = {
      ...before,
      "check.svg": `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" height="24" width="24">
<path stroke="black" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" d="M20.0000001 6L9 17.0000002L4 12"/>
</svg>
`,
    };

    // when
    const diff = diffFigmaIcons({ before, after });

    // then
    expect(diff).toEqual({ added: [], removed: [], changed: [] });
  });

  it("Icon 단위로 추가, 변경, 삭제를 원본 SVG와 함께 돌려주고, 이름 변경은 삭제 하나와 추가 하나로 본다", async () => {
    // given: x를 close로 이름을 바꾸고, check를 다시 그리고, minus를 지웠다
    const before = await readIconExportFixture();
    const { "x.svg": x, "minus.svg": minus, ...rest } = before;
    const check = before["check.svg"] ?? "";
    const redrawnCheck = check.replace("M20 6L9 17L4 12", "M20 6L10 18L4 12");
    const after = { ...rest, "check.svg": redrawnCheck, "close.svg": x ?? "" };

    // when
    const diff = diffFigmaIcons({ before, after });

    // then
    expect(diff).toEqual({
      added: [{ name: "close", svg: x }],
      removed: [
        { name: "minus", svg: minus },
        { name: "x", svg: x },
      ],
      changed: [{ name: "check", before: check, after: redrawnCheck }],
    });
  });

  it("색만 바뀌어도 변경으로 본다. 저장소의 SVG가 Figma 원본과 어긋나지 않게 하려는 것이다", async () => {
    // given
    const before = await readIconExportFixture();
    const check = before["check.svg"] ?? "";
    const recolored = check.replace('stroke="black"', 'stroke="#1D4ED8"');
    const after = { ...before, "check.svg": recolored };

    // when
    const diff = diffFigmaIcons({ before, after });

    // then
    expect(diff).toEqual({
      added: [],
      removed: [],
      changed: [{ name: "check", before: check, after: recolored }],
    });
  });

  it("어느 한쪽에 위반이 있으면 IconValidationError를 던진다", async () => {
    // given
    const before = await readIconExportFixture();
    const after = { ...before, "Check.svg": before["check.svg"] ?? "" };

    // when
    const diff = () => diffFigmaIcons({ before, after });

    // then
    expect(diff).toThrow(IconValidationError);
  });
});
