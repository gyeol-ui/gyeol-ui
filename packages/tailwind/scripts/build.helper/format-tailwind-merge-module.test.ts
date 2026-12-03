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
      "border-w-x": [{ "border-x": ["default"] }],
      "border-w-y": [{ "border-y": ["default"] }],
      "border-w-s": [{ "border-s": ["default"] }],
      "border-w-e": [{ "border-e": ["default"] }],
      "border-w-bs": [{ "border-bs": ["default"] }],
      "border-w-be": [{ "border-be": ["default"] }],
      "border-w-t": [{ "border-t": ["default"] }],
      "border-w-r": [{ "border-r": ["default"] }],
      "border-w-b": [{ "border-b": ["default"] }],
      "border-w-l": [{ "border-l": ["default"] }],
      "divide-x": [{ "divide-x": ["default"] }],
      "divide-y": [{ "divide-y": ["default"] }],
      "outline-w": [{ outline: ["focus"] }],
      "outline-offset": [{ "outline-offset": ["focus"] }],
    },
  },
};

describe(formatTailwindMergeModule.name, () => {
  it("설정 객체를 JS 모듈의 tailwindMergeConfig로 쓴다", async () => {
    // given, when
    const { js } = formatTailwindMergeModule(CONFIG);
    const module = await import(
      `data:text/javascript,${encodeURIComponent(js)}`
    );

    // then
    expect(js).toMatch(/^\/\*\*\n \* Do not edit directly/);
    expect(module.tailwindMergeConfig).toEqual(CONFIG);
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
