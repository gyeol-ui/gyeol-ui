import { describe, expect, it } from "vitest";
import { formatTailwindMergeModule } from "./format-tailwind-merge-module.ts";
import type { TailwindMergeConfig } from "./to-tailwind-merge-config.ts";

const CONFIG: TailwindMergeConfig = {
  extend: {
    theme: {
      text: ["body-md"],
      font: ["sans"],
      ease: ["standard"],
      shadow: ["raised"],
    },
    classGroups: {
      duration: [{ duration: ["fast"] }],
      "border-w": [{ border: ["default"] }],
      "border-w-x": [{ "border-x": [] }],
      "border-w-y": [{ "border-y": [] }],
      "border-w-s": [{ "border-s": [] }],
      "border-w-e": [{ "border-e": [] }],
      "border-w-bs": [{ "border-bs": [] }],
      "border-w-be": [{ "border-be": [] }],
      "border-w-t": [{ "border-t": [] }],
      "border-w-r": [{ "border-r": [] }],
      "border-w-b": [{ "border-b": [] }],
      "border-w-l": [{ "border-l": [] }],
      "divide-x": [{ "divide-x": [] }],
      "divide-y": [{ "divide-y": [] }],
      "outline-w": [{ outline: ["focus"] }],
      "outline-offset": [{ "outline-offset": ["focus"] }],
    },
  },
};

describe(formatTailwindMergeModule.name, () => {
  it("설정 객체를 JS 모듈의 tailwindMergeConfig로 쓴다", () => {
    // given, when
    const { js } = formatTailwindMergeModule(CONFIG);

    // then
    expect(js).toBe(`/**
 * Do not edit directly, this file was auto-generated.
 *
 * \`tailwind-merge\`의 \`extendTailwindMerge\`에 넘기는 설정. gyeol-ui 토큰 클래스(\`text-body-md\`, \`shadow-raised\`, \`duration-fast\`, \`outline-focus\` 등)를 올바른 그룹으로 병합하게 한다.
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
      ],
      "border-w": [
        {
          "border": [
            "default"
          ]
        }
      ],
      "border-w-x": [
        {
          "border-x": []
        }
      ],
      "border-w-y": [
        {
          "border-y": []
        }
      ],
      "border-w-s": [
        {
          "border-s": []
        }
      ],
      "border-w-e": [
        {
          "border-e": []
        }
      ],
      "border-w-bs": [
        {
          "border-bs": []
        }
      ],
      "border-w-be": [
        {
          "border-be": []
        }
      ],
      "border-w-t": [
        {
          "border-t": []
        }
      ],
      "border-w-r": [
        {
          "border-r": []
        }
      ],
      "border-w-b": [
        {
          "border-b": []
        }
      ],
      "border-w-l": [
        {
          "border-l": []
        }
      ],
      "divide-x": [
        {
          "divide-x": []
        }
      ],
      "divide-y": [
        {
          "divide-y": []
        }
      ],
      "outline-w": [
        {
          "outline": [
            "focus"
          ]
        }
      ],
      "outline-offset": [
        {
          "outline-offset": [
            "focus"
          ]
        }
      ]
    }
  }
};
`);
  });

  it("설정 객체의 모양을 타입 선언으로 쓴다", () => {
    // given, when
    const { dts } = formatTailwindMergeModule(CONFIG);

    // then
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
      "border-w": [{ border: string[] }];
      "border-w-x": [{ "border-x": string[] }];
      "border-w-y": [{ "border-y": string[] }];
      "border-w-s": [{ "border-s": string[] }];
      "border-w-e": [{ "border-e": string[] }];
      "border-w-bs": [{ "border-bs": string[] }];
      "border-w-be": [{ "border-be": string[] }];
      "border-w-t": [{ "border-t": string[] }];
      "border-w-r": [{ "border-r": string[] }];
      "border-w-b": [{ "border-b": string[] }];
      "border-w-l": [{ "border-l": string[] }];
      "divide-x": [{ "divide-x": string[] }];
      "divide-y": [{ "divide-y": string[] }];
      "outline-w": [{ outline: string[] }];
      "outline-offset": [{ "outline-offset": string[] }];
    };
  };
};
`);
  });
});
