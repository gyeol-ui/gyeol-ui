import {
  BORDER_WIDTH_CLASS_GROUPS,
  type TailwindMergeConfig,
} from "./to-tailwind-merge-config.ts";

/**
 * `tailwind-merge` 설정 객체를 `@gyeol-ui/tailwind/tailwind-merge` subpath의 JS 모듈과 타입 선언으로 쓴다.
 * JS에는 설정 값을 JSON으로 적고, `.d.ts`에는 값 대신 {@link TailwindMergeConfig}와 같은 모양의 타입을 적는다(토큰 이름이 바뀌어도 타입은 그대로다).
 *
 * @example
 * formatTailwindMergeModule({ extend: { theme: { text: ["body-md"], font: ["sans"], ease: [], shadow: [] }, classGroups: { duration: [{ duration: [] }], "border-w": [{ border: [] }], …, "outline-w": [{ outline: [] }], "outline-offset": [{ "outline-offset": [] }] } } });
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
      "      shadow: string[];",
      "    };",
      "    classGroups: {",
      "      duration: [{ duration: string[] }];",
      ...Object.entries(BORDER_WIDTH_CLASS_GROUPS).map(
        ([group, prefix]) =>
          `      ${JSON.stringify(group)}: [{ ${toPropertyKey(prefix)}: string[] }];`,
      ),
      '      "outline-w": [{ outline: string[] }];',
      '      "outline-offset": [{ "outline-offset": string[] }];',
      "    };",
      "  };",
      "};",
      "",
    ].join("\n"),
  };
}

/** 식별자로 쓸 수 있는 키(`border`)는 그대로, 아니면(`border-x`) 따옴표로 감싼다 */
function toPropertyKey(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
}

const HEADER = [
  "/**",
  " * Do not edit directly, this file was auto-generated.",
  " *",
  " * `tailwind-merge`의 `extendTailwindMerge`에 넘기는 설정. gyeol-ui 토큰 클래스(`text-body-md`, `shadow-raised`, `duration-fast`, `outline-focus` 등)를 올바른 그룹으로 병합하게 한다.",
  " */",
].join("\n");
