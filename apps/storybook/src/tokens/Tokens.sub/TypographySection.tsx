import type { CSSProperties, ReactNode } from "react";
import type { TypographyToken } from "../@shared/group-tokens-by-category.ts";
import { useComputedValuesFollowingColorScheme } from "./@shared/use-computed-values-following-color-scheme.ts";
import { CELL_STYLE, CODE_STYLE, TABLE_STYLE } from "./@shared/table-style.ts";
import { EmptyCategoryNotice } from "./@shared/EmptyCategoryNotice.tsx";

/** Text Style마다 이름, 필드의 계산된 값, 그 Style로 쓴 한국어·영어 예문을 보이는 표 */
export function TypographySection({
  tokens,
}: {
  tokens: readonly TypographyToken[];
}): ReactNode {
  const computedValues = useComputedValuesFollowingColorScheme(
    tokens.flatMap((token) =>
      FIELDS.map(({ field }) => token.cssVariables[field] ?? ""),
    ),
  );

  if (tokens.length === 0) return <EmptyCategoryNotice />;

  return (
    <table style={TABLE_STYLE}>
      <thead>
        <tr>
          <th style={CELL_STYLE}>이름</th>
          <th style={CELL_STYLE}>필드</th>
          <th style={CELL_STYLE}>예문</th>
        </tr>
      </thead>
      <tbody>
        {tokens.map((token) => (
          <tr key={token.path}>
            <td style={{ ...CELL_STYLE, ...CODE_STYLE }}>{token.path}</td>
            <td style={{ ...CELL_STYLE, ...CODE_STYLE }}>
              {FIELDS.map(({ field, label }) => (
                <div key={field}>
                  {label}{" "}
                  <span style={{ color: "var(--gyeol-fg-muted)" }}>
                    {computedValues[token.cssVariables[field] ?? ""]}
                  </span>
                </div>
              ))}
            </td>
            <td style={{ ...CELL_STYLE, ...toSampleStyle(token) }}>
              <p style={{ margin: 0 }}>{SAMPLE.ko}</p>
              <p style={{ margin: 0 }}>{SAMPLE.en}</p>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Text Style의 필드별 CSS 변수를 예문의 inline style로 칠한다 */
function toSampleStyle({ cssVariables }: TypographyToken): CSSProperties {
  const toVar = (field: string) => `var(${cssVariables[field] ?? ""})`;
  return {
    fontFamily: toVar("fontFamily"),
    fontSize: toVar("fontSize"),
    fontWeight: toVar("fontWeight"),
    lineHeight: toVar("lineHeight"),
    letterSpacing: toVar("letterSpacing"),
  };
}

/** 보여줄 필드와 표에 쓰는 이름. 공개 토큰 목록의 필드 이름(`fontSize`)을 CSS 속성 이름(`font-size`)으로 보인다 */
const FIELDS = [
  { field: "fontFamily", label: "font-family" },
  { field: "fontSize", label: "font-size" },
  { field: "fontWeight", label: "font-weight" },
  { field: "lineHeight", label: "line-height" },
  { field: "letterSpacing", label: "letter-spacing" },
] as const;

/** 한글과 라틴 글자를 함께 확인하는 예문 */
const SAMPLE = {
  ko: "다람쥐 헌 쳇바퀴에 타고파. 결이 맞는 디자인 시스템",
  en: "The quick brown fox jumps over the lazy dog. 0123456789",
};
