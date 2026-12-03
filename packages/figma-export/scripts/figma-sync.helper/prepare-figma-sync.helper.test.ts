import { describe, expect, it } from "vitest";
import type { TokenValue } from "../../src/index.ts";
import {
  formatSyncPrBody,
  formatTokenValue,
} from "./prepare-figma-sync.helper.ts";

describe(formatSyncPrBody.name, () => {
  it("추가, 삭제, 값 변경을 표 하나씩으로 쓴다", () => {
    // given, when
    const body = formatSyncPrBody({
      added: [
        {
          collection: "Primitive",
          mode: "default",
          path: "color.blue.700",
          value: {
            kind: "color",
            components: [0.1137, 0.3059, 0.8471],
            alpha: 1,
          },
        },
      ],
      removed: [
        {
          collection: "Semantic",
          mode: "dark",
          path: "border-strong",
          value: { kind: "alias", target: "color.gray.700" },
        },
      ],
      changed: [
        {
          collection: "Semantic",
          mode: "light",
          path: "ring-offset",
          before: { kind: "alias", target: "bg-surface" },
          after: { kind: "alias", target: "bg-subtle" },
        },
      ],
    });

    // then
    expect(body).toBe(
      [
        "Figma Variables를 `figma-sync` workflow로 동기화한다. 아래는 `main`의 토큰 파일과 토큰 단위로 비교한 변경 목록이다.",
        "",
        "## 추가 (1)",
        "",
        "| collection | mode | 토큰 | 값 |",
        "| --- | --- | --- | --- |",
        "| Primitive | default | `color.blue.700` | `#1D4ED8` |",
        "",
        "## 삭제 (1)",
        "",
        "| collection | mode | 토큰 | 지우기 전 값 |",
        "| --- | --- | --- | --- |",
        "| Semantic | dark | `border-strong` | `{color.gray.700}` |",
        "",
        "## 값 변경 (1)",
        "",
        "| collection | mode | 토큰 | 전 | 후 |",
        "| --- | --- | --- | --- | --- |",
        "| Semantic | light | `ring-offset` | `{bg-surface}` | `{bg-subtle}` |",
        "",
      ].join("\n"),
    );
  });

  it("비어 있는 표는 쓰지 않는다", () => {
    // given, when
    const body = formatSyncPrBody({
      added: [],
      removed: [],
      changed: [
        {
          collection: "Primitive",
          mode: "default",
          path: "spacing.4",
          before: { kind: "number", value: 16 },
          after: { kind: "number", value: 18 },
        },
      ],
    });

    // then
    expect(body).not.toContain("## 추가");
    expect(body).not.toContain("## 삭제");
    expect(body).toContain(
      "| Primitive | default | `spacing.4` | `16` | `18` |",
    );
  });
});

describe(formatTokenValue.name, () => {
  it.each([
    [{ kind: "alias", target: "color.gray.900" }, "{color.gray.900}"],
    [
      { kind: "composed-color", target: "color.white", opacity: 90 },
      "{color.white} 90%",
    ],
    [
      { kind: "color", components: [0.9804, 0.9804, 0.9804], alpha: 1 },
      "#FAFAFA",
    ],
    [{ kind: "color", components: [0, 0, 0], alpha: 0.5 }, "#00000080"],
    [{ kind: "number", value: 16 }, "16"],
    [{ kind: "duration", ms: 100 }, "100ms"],
    [
      { kind: "easing", value: "cubic-bezier(0.2, 0, 0, 1)" },
      "cubic-bezier(0.2, 0, 0, 1)",
    ],
    [{ kind: "string", value: "Pretendard" }, "Pretendard"],
    [
      {
        kind: "typography",
        fields: { fontSize: "font.size.md", lineHeight: "font.line-height.md" },
      },
      "fontSize: {font.size.md}, lineHeight: {font.line-height.md}",
    ],
    [
      {
        kind: "shadow",
        layers: [
          { color: "shadow-default", offsetY: "shadow.offset-y.sm" },
          { color: "shadow-default", offsetY: "shadow.offset-y.lg" },
        ],
      },
      "color: {shadow-default}, offsetY: {shadow.offset-y.sm} / color: {shadow-default}, offsetY: {shadow.offset-y.lg}",
    ],
    [{ kind: "other", value: "a|b" }, '"a|b"'],
  ] satisfies [TokenValue, string][])("%j → %s", (value, expected) => {
    // given, when
    const text = formatTokenValue(value);

    // then
    expect(text).toBe(expected);
  });
});
