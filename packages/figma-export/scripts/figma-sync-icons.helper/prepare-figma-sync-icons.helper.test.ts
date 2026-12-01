import { describe, expect, it } from "vitest";
import { formatSyncIconsPrBody } from "./prepare-figma-sync-icons.helper.ts";

describe(formatSyncIconsPrBody.name, () => {
  it("추가, 변경, 삭제를 Icon 이름 목록 하나씩으로 쓴다", () => {
    // given, when
    const body = formatSyncIconsPrBody({
      added: [
        { name: "close", svg: "<svg/>" },
        { name: "menu", svg: "<svg/>" },
      ],
      changed: [{ name: "check", before: "<svg/>", after: "<svg/>" }],
      removed: [{ name: "x", svg: "<svg/>" }],
    });

    // then
    expect(body).toBe(
      [
        "Figma `Icons` 페이지의 Icon을 `figma-sync-icons` workflow로 동기화한다. 아래는 `main`의 아이콘 SVG와 Icon 단위로 비교한 변경 목록이다.",
        "",
        "## 추가 (2)",
        "",
        "- `close`",
        "- `menu`",
        "",
        "## 변경 (1)",
        "",
        "- `check`",
        "",
        "## 삭제 (1)",
        "",
        "- `x`",
        "",
      ].join("\n"),
    );
  });

  it("비어 있는 목록은 쓰지 않는다", () => {
    // given, when
    const body = formatSyncIconsPrBody({
      added: [],
      changed: [],
      removed: [{ name: "x", svg: "<svg/>" }],
    });

    // then
    expect(body).toBe(
      [
        "Figma `Icons` 페이지의 Icon을 `figma-sync-icons` workflow로 동기화한다. 아래는 `main`의 아이콘 SVG와 Icon 단위로 비교한 변경 목록이다.",
        "",
        "## 삭제 (1)",
        "",
        "- `x`",
        "",
      ].join("\n"),
    );
  });
});
