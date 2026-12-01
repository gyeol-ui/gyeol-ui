/** sRGB components(0–1)를 반올림해 대문자 `#RRGGBB`로 쓴다. 미리보기의 색 견본과 값 표시에 쓴다 */
export const toHex = (components: readonly number[]): string =>
  `#${components
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`;
