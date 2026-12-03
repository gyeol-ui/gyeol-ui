import { describe, expect, it } from "vitest";
import { groupTokensByCategory } from "./group-tokens-by-category.ts";

describe(groupTokensByCategory.name, () => {
  it("color는 색, dimension은 경로의 첫 조각(spacing, radius)으로 나눈다", () => {
    // given, when
    // 지금 공개 토큰 목록에 없는 이름(bg-danger, spacing.12, radius.lg)을 섞는다.
    // 토큰 이름을 코드에 적지 않고 type과 경로만 보고 나눈다는 것을 보이기 위해서다
    const groups = groupTokensByCategory([
      { path: "bg-surface", type: "color", cssVariable: "--gyeol-bg-surface" },
      {
        path: "spacing.4",
        type: "dimension",
        cssVariable: "--gyeol-spacing-4",
      },
      { path: "bg-danger", type: "color", cssVariable: "--gyeol-bg-danger" },
      {
        path: "spacing.12",
        type: "dimension",
        cssVariable: "--gyeol-spacing-12",
      },
      {
        path: "radius.lg",
        type: "dimension",
        cssVariable: "--gyeol-radius-lg",
      },
    ]);

    // then
    expect(groups).toEqual({
      color: [
        { path: "bg-surface", cssVariable: "--gyeol-bg-surface" },
        { path: "bg-danger", cssVariable: "--gyeol-bg-danger" },
      ],
      spacing: [
        { path: "spacing.4", cssVariable: "--gyeol-spacing-4" },
        { path: "spacing.12", cssVariable: "--gyeol-spacing-12" },
      ],
      radius: [{ path: "radius.lg", cssVariable: "--gyeol-radius-lg" }],
      borderWidth: [],
      motion: [],
      focusRing: [],
      typography: [],
      shadow: [],
    });
  });

  it("border.width는 테두리 두께 범주에, border Role 색은 색 범주에 들어간다", () => {
    // given, when
    const groups = groupTokensByCategory([
      {
        path: "border-default",
        type: "color",
        cssVariable: "--gyeol-border-default",
      },
      {
        path: "border.width.default",
        type: "dimension",
        cssVariable: "--gyeol-border-width-default",
      },
    ]);

    // then
    expect(groups).toEqual({
      color: [
        { path: "border-default", cssVariable: "--gyeol-border-default" },
      ],
      spacing: [],
      radius: [],
      borderWidth: [
        {
          path: "border.width.default",
          cssVariable: "--gyeol-border-width-default",
        },
      ],
      motion: [],
      focusRing: [],
      typography: [],
      shadow: [],
    });
  });

  it("motion 범주의 duration과 easing은 모션에 들어간다", () => {
    // given, when
    const groups = groupTokensByCategory([
      {
        path: "motion.duration.fast",
        type: "duration",
        cssVariable: "--gyeol-motion-duration-fast",
      },
      {
        path: "motion.easing.standard",
        type: "easing",
        cssVariable: "--gyeol-motion-easing-standard",
      },
    ]);

    // then
    expect(groups).toEqual({
      color: [],
      spacing: [],
      radius: [],
      borderWidth: [],
      motion: [
        {
          path: "motion.duration.fast",
          cssVariable: "--gyeol-motion-duration-fast",
        },
        {
          path: "motion.easing.standard",
          cssVariable: "--gyeol-motion-easing-standard",
        },
      ],
      focusRing: [],
      typography: [],
      shadow: [],
    });
  });

  it("outline.width, outline.offset과 outline Role 색은 포커스 링 범주에 함께 들어간다", () => {
    // given, when
    // outline Role 색은 width, offset과 함께 써야 포커스 링이 되므로 색 범주가 아니라 포커스 링 범주에서 보여 준다
    const groups = groupTokensByCategory([
      {
        path: "outline-focus",
        type: "color",
        cssVariable: "--gyeol-outline-focus",
      },
      {
        path: "outline.width.focus",
        type: "dimension",
        cssVariable: "--gyeol-outline-width-focus",
      },
      {
        path: "outline.offset.focus",
        type: "dimension",
        cssVariable: "--gyeol-outline-offset-focus",
      },
    ]);

    // then
    expect(groups).toEqual({
      color: [],
      spacing: [],
      radius: [],
      borderWidth: [],
      motion: [],
      focusRing: [
        { path: "outline-focus", cssVariable: "--gyeol-outline-focus" },
        {
          path: "outline.width.focus",
          cssVariable: "--gyeol-outline-width-focus",
        },
        {
          path: "outline.offset.focus",
          cssVariable: "--gyeol-outline-offset-focus",
        },
      ],
      typography: [],
      shadow: [],
    });
  });

  it("Text Style은 Text Style 스토리에 넣고, Text Style이 가리키는 글자 Primitive(font.*)는 어느 스토리에도 넣지 않는다", () => {
    // given
    const cssVariables = {
      fontFamily: "--gyeol-typography-body-md-font-family",
      fontSize: "--gyeol-typography-body-md-font-size",
      fontWeight: "--gyeol-typography-body-md-font-weight",
      lineHeight: "--gyeol-typography-body-md-line-height",
      letterSpacing: "--gyeol-typography-body-md-letter-spacing",
    };

    // when
    const groups = groupTokensByCategory([
      {
        path: "font.family.sans",
        type: "fontFamily",
        cssVariable: "--gyeol-font-family-sans",
      },
      {
        path: "font.size.md",
        type: "dimension",
        cssVariable: "--gyeol-font-size-md",
      },
      {
        path: "font.weight.regular",
        type: "fontWeight",
        cssVariable: "--gyeol-font-weight-regular",
      },
      { path: "typography.body.md", type: "typography", cssVariables },
    ]);

    // then
    expect(groups).toEqual({
      color: [],
      spacing: [],
      radius: [],
      borderWidth: [],
      motion: [],
      focusRing: [],
      typography: [{ path: "typography.body.md", cssVariables }],
      shadow: [],
    });
  });

  it("Effect Style은 그림자 스토리에 넣고, Effect Style이 가리키는 그림자 Primitive는 어느 스토리에도 넣지 않는다. shadow Role 색은 색에 들어간다", () => {
    // given, when
    const groups = groupTokensByCategory([
      {
        path: "shadow-default",
        type: "color",
        cssVariable: "--gyeol-shadow-default",
      },
      {
        path: "shadow.offset-y.sm",
        type: "dimension",
        cssVariable: "--gyeol-shadow-offset-y-sm",
      },
      {
        path: "shadow.blur.sm",
        type: "dimension",
        cssVariable: "--gyeol-shadow-blur-sm",
      },
      {
        path: "shadow.raised",
        type: "shadow",
        cssVariable: "--gyeol-shadow-raised",
      },
      {
        path: "shadow.modal",
        type: "shadow",
        cssVariable: "--gyeol-shadow-modal",
      },
    ]);

    // then
    expect(groups).toEqual({
      color: [
        { path: "shadow-default", cssVariable: "--gyeol-shadow-default" },
      ],
      spacing: [],
      radius: [],
      borderWidth: [],
      motion: [],
      focusRing: [],
      typography: [],
      shadow: [
        { path: "shadow.raised", cssVariable: "--gyeol-shadow-raised" },
        { path: "shadow.modal", cssVariable: "--gyeol-shadow-modal" },
      ],
    });
  });

  it("Role로 시작하지 않는 alpha 그룹도 색에 들어간다", () => {
    // given, when
    // alpha.90은 bg, fg 같은 Role로 시작하지 않는다.
    // 색을 Role 이름으로 거르게 바뀌면 빠지기 쉬워 따로 확인한다
    const groups = groupTokensByCategory([
      { path: "alpha.90", type: "color", cssVariable: "--gyeol-alpha-90" },
    ]);

    // then
    expect(groups).toEqual({
      color: [{ path: "alpha.90", cssVariable: "--gyeol-alpha-90" }],
      spacing: [],
      radius: [],
      borderWidth: [],
      motion: [],
      focusRing: [],
      typography: [],
      shadow: [],
    });
  });

  // 범주를 정할 수 없는 토큰을 조용히 빼면 스토리에서 사라진다. 실패해야 토큰 스토리를 고칠 수 있다
  it.each([
    // 모르는 type
    ["border.thin", "border"],
    // shadow 범주 밖의 Effect Style
    ["elevation.md", "shadow"],
    // 모르는 범주
    ["size.4", "dimension"],
    // motion 밖의 duration
    ["delay.short", "duration"],
    // outline 범주의 모르는 그룹
    ["outline.style.focus", "dimension"],
  ])("%s(%s)가 있으면 그 경로를 담아 실패한다", (path, type) => {
    // given, when, then
    expect(() =>
      groupTokensByCategory([
        {
          path: "bg-surface",
          type: "color",
          cssVariable: "--gyeol-bg-surface",
        },
        { path, type, cssVariable: "--gyeol-x" },
      ]),
    ).toThrow(path);
  });
});
