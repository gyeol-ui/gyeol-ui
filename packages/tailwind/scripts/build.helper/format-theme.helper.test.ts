import { describe, expect, it } from "vitest";
import { toThemeDeclarations } from "./format-theme.helper.ts";

describe(toThemeDeclarations.name, () => {
  it.each([
    ["bg-surface", "--background-color-bg-surface"],
    ["fg-on-accent", "--text-color-fg-on-accent"],
    ["border-default", "--border-color-border-default"],
    ["outline-focus", "--outline-color-outline-focus"],
    ["alpha.90", "--background-color-alpha-90"],
  ])("색 %s → %s", (path, variable) => {
    // given, when, then
    expect(
      toThemeDeclarations({ path, type: "color", cssVariable: "--gyeol-x" }),
    ).toEqual([`${variable}: var(--gyeol-x);`]);
  });

  it.each([
    ["spacing.4", "dimension", "--spacing-4"],
    ["radius.md", "dimension", "--radius-md"],
    ["radius.full", "dimension", "--radius-full"],
    ["border.width.default", "dimension", "--border-width-default"],
    ["outline.width.focus", "dimension", "--outline-width-focus"],
    ["outline.offset.focus", "dimension", "--outline-offset-focus"],
    ["font.family.sans", "fontFamily", "--font-sans"],
  ] as const)("%s(%s) → %s", (path, type, variable) => {
    // given, when, then
    expect(
      toThemeDeclarations({ path, type, cssVariable: "--gyeol-x" }),
    ).toEqual([`${variable}: var(--gyeol-x);`]);
  });

  it.each([
    ["font.size.md", "dimension"],
    ["font.line-height.md", "dimension"],
    ["font.letter-spacing.tight", "dimension"],
    ["font.weight.semibold", "fontWeight"],
    ["shadow.offset-x.none", "dimension"],
    ["shadow.offset-y.sm", "dimension"],
    ["shadow.blur.sm", "dimension"],
    ["shadow.spread.none", "dimension"],
    // 그림자 색은 Effect Style 안에서만 쓴다
    ["shadow-default", "color"],
  ] as const)(
    "Style이 가리키는 Primitive와 shadow Role %s(%s) → 선언 없음",
    (path, type) => {
      // given, when, then
      expect(
        toThemeDeclarations({ path, type, cssVariable: "--gyeol-x" }),
      ).toEqual([]);
    },
  );

  it("Effect Style → --shadow-<이름>", () => {
    // given, when, then
    expect(
      toThemeDeclarations({
        path: "shadow.raised",
        type: "shadow",
        cssVariable: "--gyeol-shadow-raised",
      }),
    ).toEqual(["--shadow-raised: var(--gyeol-shadow-raised);"]);
  });

  it("Text Style → --text-<그룹>-<크기>와 줄 높이, 자간, 굵기 보조 변수", () => {
    // given, when
    const declarations = toThemeDeclarations({
      path: "typography.body.md",
      type: "typography",
      cssVariables: {
        fontFamily: "--f",
        fontSize: "--s",
        fontWeight: "--w",
        lineHeight: "--lh",
        letterSpacing: "--ls",
      },
    });

    // then
    expect(declarations).toEqual([
      "--text-body-md: var(--s);",
      "--text-body-md--line-height: var(--lh);",
      "--text-body-md--letter-spacing: var(--ls);",
      "--text-body-md--font-weight: var(--w);",
    ]);
  });

  it.each([
    // 표에 없는 Role
    ["brand-card", "color"],
    // Role로 시작하는 다른 단어
    ["background-muted", "color"],
    // 그룹이 아닌 alpha
    ["alpha", "color"],
    // 표에 없는 Role(포커스 링의 틈은 투명해서 색이 없다)
    ["ring-offset", "color"],
    // Role 뒤에 이름이 없음
    ["outline", "color"],
    // 표에 없는 범주
    ["size.4", "dimension"],
    // 범주만 있고 이름이 없음
    ["spacing", "dimension"],
    // outline 범주는 width, offset 그룹 아래에만 둔다
    ["outline.focus", "dimension"],
    ["outline.style.focus", "dimension"],
    ["outline.width", "dimension"],
    // border 범주는 width 그룹 아래에만 둔다
    ["border.default", "dimension"],
    ["border.width", "dimension"],
    ["font.family", "fontFamily"],
    // Effect Style은 shadow 범주 아래에 이름이 있어야 한다
    ["shadow", "shadow"],
    ["elevation.raised", "shadow"],
  ] as const)("%s(%s) → undefined", (path, type) => {
    // given, when, then
    expect(
      toThemeDeclarations({ path, type, cssVariable: "--gyeol-x" }),
    ).toBeUndefined();
  });
});
