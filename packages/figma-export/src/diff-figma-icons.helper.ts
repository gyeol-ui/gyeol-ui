import { optimize } from "svgo/browser";

/**
 * 비교하려고 SVG를 SVGO로 정리한다. 빌드 출력에 영향이 없는 차이를 지우려는 것이다.
 * - `preset-default`가 숫자를 소수점 3자리로 줄이고 path를 다시 쓴다. float 오차가 사라진다
 * - `sortAttrs`가 속성 순서를 정한다
 * - 색은 그대로 둔다. 빌드 출력이 같더라도 저장소의 SVG가 Figma 원본과 어긋나지 않게, 색만 바뀐 것도 변경으로 본다
 */
export const toComparableSvg = (svg: string): string =>
  optimize(svg, {
    plugins: [
      {
        name: "preset-default",
      },
      "sortAttrs",
    ],
  }).data;
