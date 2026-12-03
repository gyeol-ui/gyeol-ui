import type { TailwindMergeConfig } from "./to-tailwind-merge-config.ts";

/**
 * `tailwind-merge` 설정 객체를 `@gyeol-ui/tailwind/tailwind-merge` subpath의 JS 모듈과 타입 선언으로 쓴다.
 * 값은 JSON으로 쓰고, 타입은 값과 상관없이 {@link TailwindMergeConfig}의 모양을 그대로 쓴다.
 *
 * @example
 * formatTailwindMergeModule({ extend: { theme: { text: ["body-md"], font: ["sans"], ease: [] }, classGroups: { duration: [{ duration: [] }] } } });
 * // { js: "…export const tailwindMergeConfig = {…};\n", dts: "…export declare const tailwindMergeConfig: {…};\n" }
 */
export function formatTailwindMergeModule(config: TailwindMergeConfig): {
  js: string;
  dts: string;
} {
  return {
    js: [
      HEADER,
      `export const tailwindMergeConfig = ${JSON.stringify(config, null, 2)};`,
      "",
    ].join("\n"),
    dts: [
      HEADER,
      "export declare const tailwindMergeConfig: {",
      "  extend: {",
      "    theme: {",
      "      text: string[];",
      "      font: string[];",
      "      ease: string[];",
      "    };",
      "    classGroups: {",
      "      duration: [{ duration: string[] }];",
      "    };",
      "  };",
      "};",
      "",
    ].join("\n"),
  };
}

const HEADER = [
  "/**",
  " * Do not edit directly, this file was auto-generated.",
  " *",
  " * `tailwind-merge`의 `extendTailwindMerge`에 넘기는 설정. gyeol-ui 토큰 클래스(`text-body-md`, `duration-fast` 등)를 올바른 그룹으로 병합하게 한다.",
  " */",
].join("\n");
