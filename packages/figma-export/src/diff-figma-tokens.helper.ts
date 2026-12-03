import {
  findAliasTarget,
  findComposedColor,
  findShadowReferences,
  findTypographyReferences,
  isObject,
  roundToFourDigits,
  type ShadowField,
  type Token,
  type TypographyField,
} from "./read-figma-export.ts";

/**
 * 비교에 쓰는 토큰의 의미. Figma 내부 id(`com.figma.variableId`), `hex`, 32비트 float 오차 같은 표현 차이를 지운 값이다.
 * - `alias`: 참조 대상의 토큰 경로. 같은 collection 안의 참조 문자열과 collection을 넘는 `aliasData`를 구분하지 않는다
 * - `composed-color`: Composed Color의 참조 대상과 불투명도(0–100). Figma가 계산한 색은 대상의 값에 따르므로 보지 않는다
 * - `color`: 실제 색. components와 alpha를 소수점 4자리로 반올림한다(tokens 빌드와 같다)
 * - `number`: 실제 숫자. 소수점 4자리로 반올림한다
 * - `duration`: ms 값. 소수점 4자리로 반올림한다
 * - `easing`, `string`: CSS easing 문자열과 글꼴 이름 같은 문자열 값 그대로
 * - `typography`: Text Style. 필드 이름 → 참조 대상의 토큰 경로
 * - `shadow`: Effect Style. 겹마다 필드 이름 → 참조 대상의 토큰 경로. 한 겹이어도 배열이다
 * - `other`: 위에 해당하지 않는 값. `$value`를 그대로 둔다
 */
export type TokenValue =
  | { kind: "alias"; target: string }
  | { kind: "composed-color"; target: string; opacity: number }
  | { kind: "color"; components: number[]; alpha: number }
  | { kind: "number"; value: number }
  | { kind: "duration"; ms: number }
  | { kind: "easing"; value: string }
  | { kind: "string"; value: string }
  | { kind: "typography"; fields: Partial<Record<TypographyField, string>> }
  | { kind: "shadow"; layers: Partial<Record<ShadowField, string>>[] }
  | { kind: "other"; value: unknown };

/** 기본 export의 토큰 하나를 비교에 쓰는 의미({@link TokenValue})로 바꾼다 */
export function toTokenValue(token: Token): TokenValue {
  const composed = findComposedColor(token);
  if (composed !== undefined) {
    return {
      kind: "composed-color",
      target: composed.target,
      opacity: roundToFourDigits(composed.opacity),
    };
  }
  const aliasTarget = findAliasTarget(token);
  if (aliasTarget !== undefined) return { kind: "alias", target: aliasTarget };
  if (token.type === "typography") {
    return { kind: "typography", fields: findTypographyReferences(token) };
  }
  if (token.type === "shadow") {
    return { kind: "shadow", layers: findShadowReferences(token) };
  }
  const { value } = token;
  if (
    token.type === "duration" &&
    isObject(value) &&
    value.unit === "ms" &&
    typeof value.value === "number"
  ) {
    return { kind: "duration", ms: roundToFourDigits(value.value) };
  }
  if (
    (token.type === "easing" || token.type === "string") &&
    typeof value === "string"
  ) {
    return { kind: token.type, value };
  }
  if (token.type === "number" && typeof value === "number") {
    return { kind: "number", value: roundToFourDigits(value) };
  }
  if (
    token.type === "color" &&
    isObject(value) &&
    Array.isArray(value.components) &&
    value.components.every((c) => typeof c === "number")
  ) {
    return {
      kind: "color",
      components: value.components.map(roundToFourDigits),
      alpha: roundToFourDigits(
        typeof value.alpha === "number" ? value.alpha : 1,
      ),
    };
  }
  return { kind: "other", value };
}
