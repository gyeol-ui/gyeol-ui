import {
  type CSSProperties,
  type ReactNode,
  useLayoutEffect,
  useState,
} from "react";
import type { CategoryToken } from "../@shared/group-tokens-by-category.ts";
import { EmptyCategoryNotice } from "./@shared/EmptyCategoryNotice.tsx";
import { CELL_STYLE, CODE_STYLE, TABLE_STYLE } from "./@shared/table-style.ts";

/**
 * Effect Style마다 이름, CSS 변수, light와 dark의 그림자 상자를 보이는 표.
 * 툴바의 Color Scheme과 관계없이 두 Color Scheme을 나란히 보여, dark에서 그림자 색이 맞는지 한 화면에서 확인하게 한다.
 */
export function ShadowSection({
  tokens,
}: {
  tokens: readonly CategoryToken[];
}): ReactNode {
  const declarations = useColorSchemeDeclarations();

  if (tokens.length === 0) return <EmptyCategoryNotice />;

  return (
    <table style={TABLE_STYLE}>
      <thead>
        <tr>
          <th style={CELL_STYLE}>이름</th>
          <th style={CELL_STYLE}>CSS 변수</th>
          {COLOR_SCHEMES.map((colorScheme) => (
            <th key={colorScheme} style={CELL_STYLE}>
              {colorScheme}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {tokens.map((token) => (
          <tr key={token.cssVariable}>
            <td style={{ ...CELL_STYLE, ...CODE_STYLE }}>{token.path}</td>
            <td style={{ ...CELL_STYLE, ...CODE_STYLE }}>
              {token.cssVariable}
            </td>
            {COLOR_SCHEMES.map((colorScheme) => (
              <td
                key={colorScheme}
                style={{
                  ...CELL_STYLE,
                  ...declarations[colorScheme],
                  colorScheme,
                  background: "var(--gyeol-bg-surface)",
                }}
              >
                <div
                  style={{
                    ...BOX_STYLE,
                    boxShadow: `var(${token.cssVariable})`,
                  }}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Color Scheme마다 그 Color Scheme의 CSS 변수 선언(적힌 값 그대로, 예: `var(--gyeol-color-black)`)을 읽는다.
 *
 * `--gyeol-shadow-raised`는 `:root`에서 그때의 `--gyeol-shadow-default`로 풀린 값을 물려주므로,
 * 하위 요소에서 `--gyeol-shadow-default`만 바꿔서는 그림자 색이 바뀌지 않는다.
 * 그래서 `:root` 블록(Primitive, Style)과 Color Scheme 블록(Semantic)의 선언을 상자를 감싼 요소에 다시 선언해, 그 안에서 다시 풀리게 한다.
 * 적힌 값은 Color Scheme을 바꿔도 같으므로 한 번만 읽는다.
 */
function useColorSchemeDeclarations(): Record<
  ColorScheme,
  Record<`--${string}`, string>
> {
  const [declarations, setDeclarations] = useState<
    Record<ColorScheme, Record<`--${string}`, string>>
  >({ light: {}, dark: {} });

  useLayoutEffect(() => {
    const rules = [...document.styleSheets].flatMap((sheet) => {
      try {
        return [...sheet.cssRules];
      } catch {
        // 다른 출처의 스타일시트는 규칙을 읽을 수 없다. 토큰 CSS는 같은 출처에 있다
        return [];
      }
    });
    const read = (matches: (rule: CSSStyleRule) => boolean) =>
      Object.fromEntries(
        rules.flatMap((rule) => {
          if (!(rule instanceof CSSStyleRule) || !matches(rule)) return [];
          const { style } = rule;
          return [...style]
            .filter((name) => name.startsWith("--gyeol-"))
            .map((name) => [name, style.getPropertyValue(name).trim()]);
        }),
      );
    // 토큰 CSS의 블록 모양은 @gyeol-ui/tokens 빌드가 정한다: Primitive와 Style은 color-scheme이 없는 `:root`,
    // light Semantic은 color-scheme: light인 `:root`, dark Semantic은 `:root[data-color-scheme="dark"]`(media query 블록과 내용이 같다)
    const root = read(
      (rule) =>
        rule.selectorText === ":root" &&
        rule.style.getPropertyValue("color-scheme") === "",
    );
    setDeclarations({
      light: {
        ...root,
        ...read(
          (rule) =>
            rule.selectorText === ":root" &&
            rule.style.getPropertyValue("color-scheme") === "light",
        ),
      },
      dark: {
        ...root,
        ...read(
          (rule) => rule.selectorText === ':root[data-color-scheme="dark"]',
        ),
      },
    });
  }, []);

  return declarations;
}

const COLOR_SCHEMES = ["light", "dark"] as const;

type ColorScheme = (typeof COLOR_SCHEMES)[number];

const BOX_STYLE: CSSProperties = {
  width: 96,
  height: 64,
  margin: 16,
  borderRadius: 8,
  background: "var(--gyeol-bg-surface)",
};
