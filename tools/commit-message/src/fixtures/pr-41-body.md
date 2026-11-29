## Summary

Tailwind 기본 `dark:`는 `prefers-color-scheme`만 봐서, `<html
data-color-scheme>`을 따르는 토큰 색과 엇갈렸습니다. 생성되는 `theme.css`에
`@custom-variant dark`를 넣어 토큰의 Color Scheme 규칙과 같은 조건에서 켜지게 합니다.

```diff
 @import "@gyeol-ui/tokens/tokens.css";

 @theme inline { … }

+@custom-variant dark {
+  @media (prefers-color-scheme: dark) {
+    &:where(:root:not([data-color-scheme="light"]), :root:not([data-color-scheme="light"]) *) { @slot; }
+  }
+  &:where(:root[data-color-scheme="dark"], :root[data-color-scheme="dark"] *) { @slot; }
+}
```

| `<html>`의 `data-color-scheme` | OS가 light | OS가 dark |
|---|---|---|
| 없음 | 꺼짐 | 켜짐 |
| `"light"` | 꺼짐 | 꺼짐 |
| `"dark"` | 켜짐 | 켜짐 |

- `:where()`로 감싸서 `dark:` 클래스의 명시도는 클래스 하나와 같습니다.
- README에 `dark:` 절을 넣었습니다.
- 학습 노트 `docs/learning/tailwind-custom-variant.html`을 넣었습니다.
`@custom-variant`와 `@slot`이 채워지는 과정, `:where()`·`:root`·`*`의 뜻을 컴파일 결과와
Chrome 확인 결과로 설명합니다.

## Evidence

`dark:opacity-80`을 `@tailwindcss/node`로 컴파일해 두 갈래를
확인합니다(`packages/tailwind/scripts/format-theme.test.ts`).

```text
compile(entry.css + formatTheme(FIXTURE), ["dark:opacity-80"])
  @media (prefers-color-scheme: dark) 안의 규칙
    == .dark\:opacity-80:where(:root:not([data-color-scheme="light"]), …) { opacity: 80% }
  media 밖의 규칙
    == .dark\:opacity-80:where(:root[data-color-scheme="dark"], …) { opacity: 80% }
```

- **Before** (`@custom-variant` 없는 `main`의 `format-theme.ts`): media 안의
선택자가 `.dark\:opacity-80`뿐이고 속성 갈래 규칙이 없습니다.
  ```
  × dark:는 OS가 dark이고 <html>에 data-color-scheme="light"가 없을 때 켜진다
  × dark:는 <html data-color-scheme="dark">이면 OS 설정과 상관없이 켜진다
  Tests  2 failed | 12 passed (14)
  ```
- **After**: `Tests 14 passed (14)`. 로컬 `pnpm check`(lint, format 검사,
typecheck, test, build)도 통과했습니다.

## 병합 위험

**되돌리기:** 쉬움

생성 코드 한 블록과 테스트, README만 바뀌었습니다. 아직 배포하지 않은 패키지입니다.

**영향 범위:** `dark:`

`dark:` 클래스를 쓰는 곳만 영향을 받습니다. OS가 dark여도 `<html
data-color-scheme="light">`이면 꺼지고, OS가 light여도
`data-color-scheme="dark"`이면 켜집니다. 의도한 변화입니다.

Closes #35

🤖 Generated with [Claude Code](https://claude.com/claude-code)

---------

Co-authored-by: p-iknow <apricotsoul@gmail.com>
Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>
