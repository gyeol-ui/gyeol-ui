import {
  parseFigmaIcons,
  type FigmaIcon,
  type FigmaIconFiles,
} from "./parse-figma-icons.ts";
import { toComparableSvg } from "./diff-figma-icons.helper.ts";

/** 값이 바뀐 Icon. `before`와 `after`는 Figma에서 내보낸 SVG 문자열 그대로라 미리보기에 그대로 그린다 */
export interface IconChange {
  name: string;
  before: string;
  after: string;
}

/** 두 아이콘 SVG 묶음의 Icon 단위 차이. 추가된 Icon은 새 SVG, 삭제된 Icon은 지우기 전 SVG를 담는다 */
export interface FigmaIconDiff {
  added: FigmaIcon[];
  removed: FigmaIcon[];
  changed: IconChange[];
}

/**
 * 아이콘 SVG 묶음 두 개를 Icon 단위로 비교해 추가, 삭제, 변경을 돌려준다.
 * - Icon은 이름(파일 이름에서 `.svg`를 뗀 것)으로 구분한다. 이름 변경은 삭제 하나와 추가 하나로 나온다
 * - 변경 여부는 원본 문자열이 아니라 SVGO로 정리한 결과로 판단한다({@link toComparableSvg}). 속성 순서나 float 오차만 다르면 변경이 아니고, 색이 바뀌면 변경이다
 * - 결과는 각각 Icon 이름 순이다
 * - 두 묶음 모두 {@link parseFigmaIcons}로 검사한다. 위반이 있으면 `IconValidationError`를 던진다
 */
export function diffFigmaIcons({
  before,
  after,
}: {
  before: FigmaIconFiles;
  after: FigmaIconFiles;
}): FigmaIconDiff {
  const beforeIcons = parseFigmaIcons(before);
  const afterIcons = parseFigmaIcons(after);
  const beforeByName = new Map(beforeIcons.map((icon) => [icon.name, icon]));
  const afterByName = new Map(afterIcons.map((icon) => [icon.name, icon]));
  const diff: FigmaIconDiff = { added: [], removed: [], changed: [] };
  for (const icon of beforeIcons) {
    const next = afterByName.get(icon.name);
    if (next === undefined) {
      diff.removed.push(icon);
    } else if (toComparableSvg(icon.svg) !== toComparableSvg(next.svg)) {
      diff.changed.push({ name: icon.name, before: icon.svg, after: next.svg });
    }
  }
  for (const icon of afterIcons) {
    if (!beforeByName.has(icon.name)) diff.added.push(icon);
  }
  return diff;
}
