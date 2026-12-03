import { describe, expect, it } from "vitest";
import { formatTailwindMergeModule } from "./format-tailwind-merge-module.ts";

describe(formatTailwindMergeModule.name, () => {
  it("설정 객체를 JS 모듈의 tailwindMergeConfig로, 그 모양을 타입 선언으로 쓴다", () => {
    // given, when
    const { js, dts } = formatTailwindMergeModule({
      extend: {
        theme: {
          text: ["body-md"],
          font: ["sans"],
          ease: ["standard"],
          shadow: ["raised"],
        },
        classGroups: { duration: [{ duration: ["fast"] }] },
      },
    });

    // then
    expect(js).toBe(`/**
 * Do not edit directly, this file was auto-generated.
 *
 * \`tailwind-merge\`의 \`extendTailwindMerge\`에 넘기는 설정. gyeol-ui 토큰 클래스(\`text-body-md\`, \`shadow-raised\`, \`duration-fast\` 등)를 올바른 그룹으로 병합하게 한다.
 */
export const tailwindMergeConfig = {
  "extend": {
    "theme": {
      "text": [
        "body-md"
      ],
      "font": [
        "sans"
      ],
      "ease": [
        "standard"
      ],
      "shadow": [
        "raised"
      ]
    },
    "classGroups": {
      "duration": [
        {
          "duration": [
            "fast"
          ]
        }
      ]
    }
  }
};
`);
    expect(dts).toContain(`export declare const tailwindMergeConfig: {
  extend: {
    theme: {
      text: string[];
      font: string[];
      ease: string[];
      shadow: string[];
    };
    classGroups: {
      duration: [{ duration: string[] }];
    };
  };
};
`);
  });
});
