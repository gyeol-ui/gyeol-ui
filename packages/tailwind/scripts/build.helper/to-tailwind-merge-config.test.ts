import { extendTailwindMerge } from "tailwind-merge";
import { describe, expect, it } from "vitest";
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
  toTypography("body.md"),
  toTypography("body.sm"),
];

/** Text Style 공개 토큰 */
function toTypography(name: string): PublicToken {
  const prefix = `--gyeol-typography-${name.replace(".", "-")}`;
  return {
    path: `typography.${name}`,
    type: "typography",
    cssVariables: {
      fontFamily: `${prefix}-font-family`,
      fontSize: `${prefix}-font-size`,
      fontWeight: `${prefix}-font-weight`,
      lineHeight: `${prefix}-line-height`,
      letterSpacing: `${prefix}-letter-spacing`,
    },
  };
}

describe(toTailwindMergeConfig.name, () => {
  it("Text Style을 text theme에, 글꼴을 font theme에 넣는다", () => {
    // given, when
    const config = toTailwindMergeConfig(FIXTURE);

    // then
    expect(config).toEqual({
      extend: { theme: { text: ["body-md", "body-sm"], font: ["sans"] } },
    });
  });

  it.each([
    // 크기와 색은 서로 지우지 않는다
    ["text-body-md text-fg-muted", "text-body-md text-fg-muted"],
    // 같은 Text Style 그룹은 뒤만 남는다
    ["text-body-md text-body-sm", "text-body-sm"],
    // 글꼴과 굵기는 서로 지우지 않는다
    ["font-sans font-medium", "font-sans font-medium"],
  ])("extendTailwindMerge에 넘기면 %s를 %s로 병합한다", (input, expected) => {
    // given
    const twMerge = extendTailwindMerge(toTailwindMergeConfig(FIXTURE));

    // when
    const merged = twMerge(input);

    // then
    expect(merged).toBe(expected);
  });
});
