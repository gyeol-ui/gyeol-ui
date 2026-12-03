import postcss, { AtRule } from "postcss";

/** CSS 규칙 하나. 감싼 `@media`의 조건(없으면 undefined), 선택자, 선언(속성 → 값) */
export interface CssRule {
  media: string | undefined;
  selector: string;
  declarations: Record<string, string>;
}

/**
 * CSS에서 클래스를 고르는 규칙을 모두 찾는다. 없으면 빈 배열이다.
 * 클래스 이름은 HTML에 쓰는 그대로 받는다(`dark:opacity-80`). CSS의 이스케이프(`.dark\:opacity-80`)는 이 함수가 맞춘다.
 *
 * @example
 * findRules({
 *   css: "@media (hover: hover) { .a:hover { color: red; } }",
 *   className: "a",
 * });
 * // [{ media: "(hover: hover)", selector: ".a:hover", declarations: { color: "red" } }]
 */
export function findRules({
  css,
  className,
}: {
  css: string;
  className: string;
}): CssRule[] {
  const escaped = className
    .replaceAll(":", "\\:")
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const selector = new RegExp(`\\.${escaped}(?![\\w-])`);
  const rules: CssRule[] = [];
  postcss.parse(css).walkRules((rule) => {
    if (!selector.test(rule.selector)) return;
    const declarations: Record<string, string> = {};
    rule.walkDecls((decl) => {
      declarations[decl.prop] = decl.value;
    });
    const media =
      rule.parent instanceof AtRule && rule.parent.name === "media"
        ? rule.parent.params
        : undefined;
    rules.push({ media, selector: rule.selector, declarations });
  });
  return rules;
}

/**
 * CSS에서 클래스를 고르는 규칙들의 선언을 하나로 합친다. 규칙이 없으면 undefined.
 * 조건(`@media`, 선택자)은 버리므로, 클래스가 어떤 값을 내는지만 볼 때 쓴다.
 *
 * @example
 * findDeclarations({ css: ".p-4 { padding: 16px; }", className: "p-4" });
 * // { padding: "16px" }
 */
export function findDeclarations({
  css,
  className,
}: {
  css: string;
  className: string;
}): Record<string, string> | undefined {
  const rules = findRules({ css, className });
  if (rules.length === 0) return undefined;
  return Object.assign({}, ...rules.map(({ declarations }) => declarations));
}

/** `@keyframes` 안의 단계 하나. 단계 선택자(`from`, `to`, `50%`)와 선언(속성 → 값) */
export interface KeyframeStep {
  selector: string;
  declarations: Record<string, string>;
}

/**
 * CSS에서 이름이 `name`인 `@keyframes`의 단계를 모두 찾는다. 같은 이름이 여러 번 나오면 차례로 이어 붙이고, 없으면 빈 배열이다.
 *
 * @example
 * findKeyframes({
 *   css: "@keyframes spin { to { transform: rotate(360deg); } }",
 *   name: "spin",
 * });
 * // [{ selector: "to", declarations: { transform: "rotate(360deg)" } }]
 */
export function findKeyframes({
  css,
  name,
}: {
  css: string;
  name: string;
}): KeyframeStep[] {
  const steps: KeyframeStep[] = [];
  postcss.parse(css).walkAtRules("keyframes", (atRule) => {
    if (atRule.params !== name) return;
    atRule.walkRules((rule) => {
      const declarations: Record<string, string> = {};
      rule.walkDecls((decl) => {
        declarations[decl.prop] = decl.value;
      });
      steps.push({ selector: rule.selector, declarations });
    });
  });
  return steps;
}
