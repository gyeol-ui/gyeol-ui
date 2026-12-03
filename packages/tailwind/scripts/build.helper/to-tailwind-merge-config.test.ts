import { extendTailwindMerge } from "tailwind-merge";
import { describe, expect, it } from "vitest";
import { toTypographyToken } from "./__test__/typography-token.ts";
import type { PublicToken } from "./format-theme.ts";
import { toTailwindMergeConfig } from "./to-tailwind-merge-config.ts";

const FIXTURE: PublicToken[] = [
  { path: "fg-muted", type: "color", cssVariable: "--gyeol-fg-muted" },
  {
    path: "font.family.sans",
    type: "fontFamily",
    cssVariable: "--gyeol-font-family-sans",
  },
  {
    path: "font.weight.regular",
    type: "fontWeight",
    cssVariable: "--gyeol-font-weight-regular",
  },
  toTypographyToken("body.md"),
  toTypographyToken("body.sm"),
  {
    path: "motion.duration.fast",
    type: "duration",
    cssVariable: "--gyeol-motion-duration-fast",
  },
  {
    path: "motion.duration.slow",
    type: "duration",
    cssVariable: "--gyeol-motion-duration-slow",
  },
  {
    path: "motion.easing.standard",
    type: "easing",
    cssVariable: "--gyeol-motion-easing-standard",
  },
  {
    path: "shadow-default",
    type: "color",
    cssVariable: "--gyeol-shadow-default",
  },
  {
    path: "shadow.raised",
    type: "shadow",
    cssVariable: "--gyeol-shadow-raised",
  },
  { path: "shadow.modal", type: "shadow", cssVariable: "--gyeol-shadow-modal" },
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
];

describe(toTailwindMergeConfig.name, () => {
  it("Text Style을 text theme에, 글꼴을 font theme에, easing을 ease theme에, Effect Style을 shadow theme에, duration·outline 굵기·outline 틈을 각 그룹에 넣는다", () => {
    // given, when
    const config = toTailwindMergeConfig(FIXTURE);

    // then
    expect(config).toEqual({
      extend: {
        theme: {
          text: ["body-md", "body-sm"],
          font: ["sans"],
          ease: ["standard"],
          shadow: ["raised", "modal"],
        },
        classGroups: {
          duration: [{ duration: ["fast", "slow"] }],
          "outline-w": [{ outline: ["focus"] }],
          "outline-offset": [{ "outline-offset": ["focus"] }],
        },
      },
    });
  });

  it.each([
    // 크기와 색은 서로 지우지 않는다
    ["text-body-md text-fg-muted", "text-body-md text-fg-muted"],
    // 같은 Text Style 그룹은 뒤만 남는다
    ["text-body-md text-body-sm", "text-body-sm"],
    // 글꼴과 굵기는 서로 지우지 않는다
    ["font-sans font-medium", "font-sans font-medium"],
    // 같은 duration 그룹은 뒤만 남는다
    ["duration-fast duration-slow", "duration-slow"],
    // easing과 duration은 서로 지우지 않는다
    ["ease-standard duration-fast", "ease-standard duration-fast"],
    // 같은 easing 그룹은 뒤만 남는다
    ["ease-linear ease-standard", "ease-standard"],
    // 같은 Effect Style 그룹은 뒤만 남는다
    ["shadow-raised shadow-modal", "shadow-modal"],
    // Effect Style과 그림자 없애기는 같은 그룹이다
    ["shadow-raised shadow-none", "shadow-none"],
    // 같은 애니메이션 그룹은 뒤만 남는다
    ["animate-spin animate-none", "animate-none"],
    ["animate-none animate-spin", "animate-spin"],
    // 애니메이션과 transition의 시간은 서로 지우지 않는다
    ["animate-spin duration-fast", "animate-spin duration-fast"],
    // 포커스 링의 굵기, 틈, 색은 서로 지우지 않는다
    [
      "outline-focus outline-offset-focus outline-outline-focus",
      "outline-focus outline-offset-focus outline-outline-focus",
    ],
    // outline 굵기와 색은 서로 지우지 않는다
    [
      "outline-focus outline-outline-focus",
      "outline-focus outline-outline-focus",
    ],
    // outline 틈과 색은 서로 지우지 않는다
    [
      "outline-offset-focus outline-outline-focus",
      "outline-offset-focus outline-outline-focus",
    ],
    // 같은 outline 굵기 그룹은 뒤만 남는다
    ["outline-focus outline-2", "outline-2"],
    // 같은 outline 틈 그룹은 뒤만 남는다
    ["outline-offset-focus outline-offset-2", "outline-offset-2"],
  ])("extendTailwindMerge에 넘기면 %s를 %s로 병합한다", (input, expected) => {
    // given
    const twMerge = extendTailwindMerge(toTailwindMergeConfig(FIXTURE));

    // when
    const merged = twMerge(input);

    // then
    expect(merged).toBe(expected);
  });
});
