import {
  type CSSProperties,
  type ReactNode,
  useLayoutEffect,
  useState,
} from "react";
import type {
  CategoryToken,
  TokenCategory,
} from "../@shared/group-tokens-by-category.ts";
import { findFocusRingVariables } from "./TokenSection.helper.ts";

/**
 * 한 범주의 Token마다 시각화, 이름, CSS 변수, 계산된 값을 보이는 표.
 * 표에 포인터를 올리면 모션 막대가 함께 움직여 duration과 easing을 나란히 비교할 수 있다.
 */
export function TokenSection({
  category,
  tokens,
}: {
  category: TokenCategory;
  tokens: readonly CategoryToken[];
}): ReactNode {
  const computedValues = useComputedValuesFollowingColorScheme(
    tokens.map((token) => token.cssVariable),
  );
  const [hovered, setHovered] = useState(false);

  // 범주를 먼저 만들고 토큰은 Figma 동기화로 나중에 들어올 수 있다. 빈 표가 깨진 화면으로 보이지 않게 알린다
  if (tokens.length === 0) {
    return (
      <p style={EMPTY_STYLE}>
        아직 이 범주의 토큰이 없습니다. Figma에서 동기화하면 나타납니다.
      </p>
    );
  }

  return (
    <table
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      style={{
        width: "100%",
        borderCollapse: "collapse",
        fontFamily: "system-ui, sans-serif",
        fontSize: 14,
        color: "var(--gyeol-fg-default)",
        background: "var(--gyeol-bg-surface)",
      }}
    >
      <thead>
        <tr>
          <th style={CELL_STYLE}>미리보기</th>
          <th style={CELL_STYLE}>이름</th>
          <th style={CELL_STYLE}>CSS 변수</th>
          <th style={CELL_STYLE}>계산된 값</th>
        </tr>
      </thead>
      <tbody>
        {tokens.map((token) => (
          <tr key={token.cssVariable}>
            <td style={CELL_STYLE}>
              {PREVIEWS[category]({ token, tokens, hovered })}
            </td>
            <td style={{ ...CELL_STYLE, ...CODE_STYLE }}>{token.path}</td>
            <td style={{ ...CELL_STYLE, ...CODE_STYLE }}>
              {token.cssVariable}
            </td>
            <td
              style={{
                ...CELL_STYLE,
                ...CODE_STYLE,
                color: "var(--gyeol-fg-muted)",
              }}
            >
              {computedValues[token.cssVariable]}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * CSS 변수마다 `<html>`에서 계산된 값을 돌려준다. 키는 CSS 변수 이름이다.
 *
 * 페인트 전에 읽어 첫 화면에 빈 값이 보이지 않게 한다. color scheme이 바뀌면
 * (OS의 `prefers-color-scheme`, `<html>`의 `data-color-scheme`) 다시 읽는다.
 */
function useComputedValuesFollowingColorScheme(
  cssVariables: readonly string[],
): Record<string, string> {
  const [computedValues, setComputedValues] = useState<Record<string, string>>(
    {},
  );

  // 호출할 때마다 새 배열이 와도 이름이 같으면 다시 구독하지 않도록 문자열로 비교한다
  const cssVariablesKey = cssVariables.join("\n");

  useLayoutEffect(() => {
    const names = cssVariablesKey === "" ? [] : cssVariablesKey.split("\n");
    const readAll = (): void => {
      setComputedValues(
        Object.fromEntries(
          names.map((name) => [name, readComputedValue(name)]),
        ),
      );
    };
    readAll();

    const darkQuery = matchMedia("(prefers-color-scheme: dark)");
    darkQuery.addEventListener("change", readAll);
    const observer = new MutationObserver(readAll);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-color-scheme"],
    });

    return () => {
      darkQuery.removeEventListener("change", readAll);
      observer.disconnect();
    };
  }, [cssVariablesKey]);

  return computedValues;
}

/** `<html>`에서 CSS 변수의 계산된 값을 읽는다 */
function readComputedValue(cssVariable: string): string {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(cssVariable)
    .trim();
}

/** 포커스 링 미리보기 버튼의 class. `:focus-visible`은 inline style로 쓸 수 없어 아래 CSS로 그린다 */
const FOCUS_RING_PREVIEW_CLASS = "gyeol-token-focus-ring-preview";

/**
 * 키보드로 포커스했을 때(`:focus-visible`)만 포커스 링을 그린다. 링의 칸은 버튼의 inline style에 둔 CSS 변수로 받는다.
 * 이름이 같은 토큰이 없는 칸은 브라우저 기본값(굵기 medium, 틈 0, 글자색)으로 둔다.
 */
const FOCUS_RING_PREVIEW_CSS = `
.${FOCUS_RING_PREVIEW_CLASS}:focus {
  outline: none;
}
.${FOCUS_RING_PREVIEW_CLASS}:focus-visible {
  outline-style: solid;
  outline-width: var(--preview-outline-width, medium);
  outline-offset: var(--preview-outline-offset, 0);
  outline-color: var(--preview-outline-color, currentColor);
}
`;

/** 이름이 같은 포커스 링 토큰을 미리보기 버튼의 CSS 변수로 넘긴다. 키가 CSS 사용자 정의 속성이라 CSSProperties가 아니다 */
function toFocusRingPreviewStyle({
  token,
  tokens,
}: {
  token: CategoryToken;
  tokens: readonly CategoryToken[];
}): Record<`--${string}`, string> {
  const { width, offset, color } = findFocusRingVariables({
    tokens,
    path: token.path,
  });
  return {
    ...(width && { "--preview-outline-width": `var(${width})` }),
    ...(offset && { "--preview-outline-offset": `var(${offset})` }),
    ...(color && { "--preview-outline-color": `var(${color})` }),
  };
}

/**
 * 범주마다 Token 값을 칠해 보이는 시각화. 모두 `var(--gyeol-…)`를 inline style로 칠한다.
 * `tokens`는 같은 범주의 Token 전부다. 포커스 링처럼 여러 Token을 함께 써야 보이는 범주가 쓴다.
 * `hovered`는 표에 포인터가 올라가 있는지다. 모션 막대가 쓴다
 */
const PREVIEWS: Record<
  TokenCategory,
  (props: {
    token: CategoryToken;
    tokens: readonly CategoryToken[];
    hovered: boolean;
  }) => ReactNode
> = {
  color: ({ token }) => (
    <div
      style={{
        width: 48,
        height: 48,
        borderRadius: 6,
        border: "1px solid var(--gyeol-border-default)",
        background: `var(${token.cssVariable})`,
      }}
    />
  ),
  spacing: ({ token }) => (
    <div
      style={{
        width: `var(${token.cssVariable})`,
        height: 16,
        background: "var(--gyeol-bg-accent)",
      }}
    />
  ),
  radius: ({ token }) => (
    <div
      style={{
        width: 64,
        height: 64,
        borderRadius: `var(${token.cssVariable})`,
        border: "2px solid var(--gyeol-bg-accent)",
        background: "var(--gyeol-bg-subtle)",
      }}
    />
  ),
  motion: ({ token, hovered }) => (
    <div
      style={{
        position: "relative",
        width: MOTION_TRACK_WIDTH,
        height: 16,
        borderRadius: 8,
        background: "var(--gyeol-bg-subtle)",
      }}
    >
      <div
        style={{
          width: 16,
          height: 16,
          borderRadius: 8,
          background: "var(--gyeol-bg-accent)",
          transform: hovered
            ? `translateX(${MOTION_TRACK_WIDTH - 16}px)`
            : "translateX(0)",
          transition: `transform ${formatMotionTiming(token)}`,
        }}
      />
    </div>
  ),
  focusRing: ({ token, tokens }) => (
    <>
      {/* href가 같은 <style>은 React가 한 번만 넣으므로 행마다 그려도 된다 */}
      <style href={FOCUS_RING_PREVIEW_CLASS} precedence="default">
        {FOCUS_RING_PREVIEW_CSS}
      </style>
      <button
        type="button"
        className={FOCUS_RING_PREVIEW_CLASS}
        style={{
          ...toFocusRingPreviewStyle({ token, tokens }),
          padding: "8px 12px",
          borderRadius: 6,
          border: "1px solid var(--gyeol-border-default)",
          background: "var(--gyeol-bg-surface)",
          color: "var(--gyeol-fg-default)",
          font: "inherit",
        }}
      >
        Tab으로 포커스
      </button>
    </>
  ),
};

const MOTION_TRACK_WIDTH = 160;

/**
 * 모션 막대의 transition 시간과 easing을 쓴다. 비교하는 쪽만 토큰을 쓰고 나머지는 고정한다.
 * - duration 토큰: 그 시간 동안 linear로 움직여, 시간 차이만 보이게 한다
 * - easing 토큰: 1초 동안 그 easing으로 움직인다. duration 토큰(100–300ms)으로는 곡선 모양을 눈으로 구분하기 어렵다
 */
function formatMotionTiming(token: CategoryToken): string {
  const variable = `var(${token.cssVariable})`;
  return token.path.startsWith("motion.duration.")
    ? `${variable} linear`
    : `1000ms ${variable}`;
}

const EMPTY_STYLE: CSSProperties = {
  margin: 0,
  padding: "12px 16px",
  fontFamily: "system-ui, sans-serif",
  fontSize: 14,
  color: "var(--gyeol-fg-muted)",
};

const CELL_STYLE: CSSProperties = {
  padding: "12px 16px",
  borderBottom: "1px solid var(--gyeol-border-default)",
  textAlign: "left",
  verticalAlign: "middle",
};

const CODE_STYLE: CSSProperties = {
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  fontSize: 13,
};
