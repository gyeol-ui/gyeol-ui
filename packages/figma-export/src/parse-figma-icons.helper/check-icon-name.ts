import type { Violation } from "../@shared/violation.ts";

/**
 * 파일 이름은 폴더 없이 영문 소문자로 시작하는 kebab-case에 `.svg`를 붙인 것이다. Figma 컴포넌트 이름이 곧 파일 이름이다.
 * 숫자로 시작하면 React 컴포넌트 이름(`2faIcon`)이 JS 식별자가 될 수 없다.
 */
export function checkIconName(file: string): Violation[] {
  return ICON_FILE.test(file)
    ? []
    : [
        {
          file,
          path: "",
          rule: "icon-name",
          detail:
            "파일 이름은 폴더 없이 영문 소문자로 시작하는 kebab-case(소문자, 숫자, -)에 .svg를 붙인 것이어야 한다",
        },
      ];
}

const ICON_FILE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*\.svg$/;
