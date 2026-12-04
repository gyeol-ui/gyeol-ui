# gyeol-ui 로드맵

## 목표

디자인 시스템 엔지니어로 성장하는 것이 목표다. 시중 디자인 시스템 규모(약 40개 컴포넌트)의 오픈소스를 직접 만들면서 배운다. 기간은 정해 두지 않고, Figma 연동을 가장 깊게 다룬다.

- 패키지 스코프는 `@gyeol-ui/*`, 라이선스는 MIT다.
- 문서는 한국어로 쓴다. 영어 병행은 나중에 검토한다.
- 만드는 방법(구조, 도구, 스타일, 컴포넌트, Figma, 품질, 릴리스)은 [아키텍처](./architecture.md)를, 용어는 [GLOSSARY.md](../GLOSSARY.md)를, 주요 결정의 이유는 [docs/adr/](./adr/)를 따른다.
- 작업 절차는 [워크플로우](./workflow.md)를 따른다.

## 범위

- 웹뷰 대응을 포함한다: safe-area, 가상 키보드, 터치 영역, 폰트 스케일, 앱 테마 동기화, 스크롤 잠금, 뒤로가기 연동(브리지는 주입받는다).
- 네이티브 크로스플랫폼(iOS/Android 토큰 결과물, 네이티브 컴포넌트)은 제외한다.

## 단계

| 단계 | 만드는 것 | 주로 배우는 것 |
|---|---|---|
| Phase 0 | 토큰 파이프라인, Tailwind 테마, 아이콘 파이프라인(Figma → SVG → React), Storybook, CI와 릴리스 기반 · Figma ① | DTCG, Style Dictionary, 토큰 계층 설계, Figma Plugin API, 모노레포, release-please |
| Phase 1 | Button, IconButton, Text/Heading, Checkbox, Radio, Switch, TextField, Tabs, Dialog, Menu, Tooltip (Base UI 위에) · Figma ④ | WAI-ARIA APG를 테스트로 검증하기, Base UI 구현 읽기(포커스 관리 등), compound 감싸기와 `render` prop, 접근성 CI, Figma 컴포넌트 property와 TS 타입 매핑 |
| Phase 2 | Select, Combobox, Popover, Toast, NumberField, Slider (Base UI 기본, 막히면 React Aria hooks) → **1.0** | 한국어 IME, 위치 계산, 필요하면 React Aria hooks와 stately |
| Phase 3 | BottomSheet, safe-area, 키보드 대응, 뒤로가기 연동, 폰트 스케일 대응(글자 토큰 단위 검토) | 웹뷰 경험을 디자인 시스템 관점으로 정리 |
| Phase 4 | DatePicker, Table, 가상화 List, Pagination | i18n, 가상화, 성능 |
| 전 단계에 걸쳐 | Figma ⑤ ⑥, 예제 앱, 도입률 측정, 문서 사이트와 문서 자동화, eslint-plugin, 1.0 이후 하위호환과 codemod | AI 생산물 검증, 디자인 시스템 거버넌스, DX |

## Phase 0 스펙

순서대로 진행한다. CI는 1번에서 뼈대를 만들고, 각 스펙이 자기 검사를 추가한다.

1. **모노레포 기반** (완료, 노트: [concurrency](./learning/github-actions-concurrency.html), [release-please 다음 버전](./learning/squash-merge-and-release-please.html), [oxlint 범주](./learning/oxlint-categories.html)): 루트 도구 설정, 최소 CI, `packages/tokens` 껍데기(자명한 함수 하나와 테스트 하나). 다른 패키지와 앱은 각자의 스펙에서 만든다. TS 7에서 tsdown의 타입 선언 생성과 oxlint 타입 인식 lint가 도는지 여기서 검증하고, 막히면 TS 6으로 내리고 타입 인식 lint를 끈다.
2. **토큰 파이프라인** (완료, spec: [#16](https://github.com/gyeol-ui/gyeol-ui/issues/16), 노트: [collection과 mode](./learning/figma-collection-and-mode.html), [Style Dictionary 빌드](./learning/style-dictionary-build.html), [dark 블록이 두 개인 이유](./learning/color-scheme-blocks.html)): `packages/tokens`, DTCG JSON → CSS 변수와 TS 상수. 입력은 손으로 쓴 **임시 씨앗 토큰**(색과 간격 몇 개, Figma collection 구조를 따름)이다.
3. **Tailwind 테마** (완료, spec: [#31](https://github.com/gyeol-ui/gyeol-ui/issues/31), 노트: [`@theme inline`](./learning/tailwind-theme-inline.html), [`@custom-variant`로 `dark:` 다시 정의하기](./learning/tailwind-custom-variant.html)): `packages/tailwind`, `@theme` CSS. `prettier-plugin-tailwindcss`는 Tailwind 클래스를 쓰는 패키지가 처음 생기는 Phase 1 컴포넌트 기반 스펙에서 추가한다([#36](https://github.com/gyeol-ui/gyeol-ui/issues/36)).
4. **Storybook** (완료, spec: [#43](https://github.com/gyeol-ui/gyeol-ui/issues/43), 배포: [Storybook](https://gyeol-ui.github.io/gyeol-ui/)): `apps/storybook`, 토큰을 보여주는 스토리.
5. **릴리스 기반** (완료, spec: [#55](https://github.com/gyeol-ui/gyeol-ui/issues/55)): release-please, `@gyeol-ui/tokens`와 `@gyeol-ui/tailwind`를 npm에 0.x로 실제 배포한다. `react`는 Phase 1에서 첫 컴포넌트와 함께 배포하고, `figma-plugin`은 private으로 둔다.
6. **Figma ① 토큰 내보내기 플러그인** (완료, spec: [#68](https://github.com/gyeol-ui/gyeol-ui/issues/68), 첫 동기화 PR: [#97](https://github.com/gyeol-ui/gyeol-ui/pull/97)): 씨앗 토큰을 Figma에 한 번 옮겨 적고, Figma 기본 DTCG export 결과로 교체한다([ADR-0006](./adr/0006-figma-native-dtcg-as-token-source.md)). 그 뒤로 토큰 JSON을 손으로 편집하지 않는다([ADR-0001](./adr/0001-figma-as-source-of-truth.md)). 플러그인이 Figma에서 고친 토큰을 PR로 올려 merge되면 끝난다.
7. ~~**Figma ② Drift 검사**~~ (취소): [ADR-0006](./adr/0006-figma-native-dtcg-as-token-source.md) 이후 토큰 JSON이 곧 Figma 기본 export라서, 코드와 비교할 Figma 스냅샷이 따로 없다. Figma만 바뀐 경우는 Variables REST API가 Enterprise 전용이라 CI에서 잡을 수 없다. 손 편집은 규칙으로 막는다([ADR-0001](./adr/0001-figma-as-source-of-truth.md)).
8. **아이콘 파이프라인** (완료, spec: [#100](https://github.com/gyeol-ui/gyeol-ui/issues/100), 첫 동기화 PR: [#122](https://github.com/gyeol-ui/gyeol-ui/pull/122), 노트: [SVGO와 SVGR](./learning/svgo-svgr-icon-pipeline.html)): Figma → SVG → React.

## Phase 1 스펙

순서대로 진행한다. 1과 2는 서로 막지 않아 동시에 진행할 수 있고, 3은 둘 다에 막힌다. 컴포넌트 스펙은 단순한 것에서 복잡한 것으로, 스펙마다 새로 배울 거리를 하나씩 연다. 규칙은 [아키텍처](./architecture.md)와 [코딩 규칙](./coding-standards.md)을 따르고, 각 스펙의 인터뷰는 그 컴포넌트의 API와 동작만 정한다.

1. **토큰** (완료, spec: [#167](https://github.com/gyeol-ui/gyeol-ui/issues/167), 첫 동기화 PR: [#189](https://github.com/gyeol-ui/gyeol-ui/pull/189)): 타이포그래피, 그림자, 포커스 링, 모션 토큰을 더한다. 플러그인이 Text·Effect Style을 읽는 것부터 검증, 빌드, Tailwind 테마, `tailwind-merge` 설정 생성, Storybook까지의 경로와 Figma 초기 값, `ring-offset` Role 삭제, Tailwind 기본값 비우기다([아키텍처](./architecture.md)의 "토큰 범주를 더하는 절차", [ADR-0012](./adr/0012-plugin-exports-styles-as-composite-tokens.md)).
2. **컴포넌트 기반** (완료, spec: [#195](https://github.com/gyeol-ui/gyeol-ui/issues/195)): 공개 컴포넌트 없이 `packages/react`와 검사 도구를 만든다. 검증은 Base UI `Button`을 얇게 감싼 임시 fixture로 한다. fixture는 테스트와 스토리 안에만 두고 export하지 않으며, Button 스펙에서 지운다.
   - `packages/react` 껍데기(tsdown, subpath export, `'use client'`가 빌드 결과에 남는지 확인)
   - `tailwind.css`(`@source "./dist"`). Vite(`@tailwindcss/vite`)와 `@tailwindcss/postcss`에서 컴포넌트 클래스가 생성되는지 임시 fixture 앱으로 한 번 확인하고 결과를 [아키텍처](./architecture.md)에 적는다. CI에 상시 두지 않는다.
   - `@shared`의 `cn`, `mergeClassName`
   - `prettier-plugin-tailwindcss`([#36](https://github.com/gyeol-ui/gyeol-ui/issues/36)), oxlint `react`/`jsx-a11y`
   - Storybook Vitest addon, 브라우저 모드 테스트, a11y `test: 'error'`, 공용 conformance 테스트
   - CI `react-18` job
   - `@gyeol-ui/react` README의 설치·설정 부분, Storybook `main.ts`에 `packages/*/src/**/*.mdx` 추가
3. **Button** (완료, spec: [#210](https://github.com/gyeol-ui/gyeol-ui/issues/210)): 첫 컴포넌트. 스펙 마지막에 `@gyeol-ui/react`를 `0.1.0`으로 처음 배포한다([아키텍처](./architecture.md)의 "릴리스").
4. **Figma ④ Code Connect** (완료, spec: [#234](https://github.com/gyeol-ui/gyeol-ui/issues/234)): Button Code Connect template을 첫 예로 만든다(아래 "Figma 연동 단계").
5. **IconButton**: Base UI `Button` 위에 만든다. Icon만 있는 컨트롤의 접근 가능한 이름.
6. **Text/Heading**: Base UI 없이 `useRender`로 직접 만든다. Figma 컴포넌트는 없다.
7. **Checkbox**: 첫 폼 컨트롤.
8. **Radio**: 그룹과 화살표 키 이동.
9. **Switch**: 폼 컨트롤 State Attribute 패턴을 굳힌다.
10. **TextField**: Base UI `Field`, label·description·error 연결.
11. **Tabs**: roving focus와 수동·자동 활성화.
12. **Tooltip**: 첫 위치 계산(Floating UI)과 지연. 그림자를 처음 쓰는 스펙이라 dark에서 떠 있는 표면을 어떻게 구분할지도 정한다. dark의 `bg-surface`(`#09090B`) 위에서는 `shadow-default`(검정 40%)가 거의 보이지 않으므로, 표면 색(예: `bg-subtle`이나 새 Semantic `bg-overlay`)과 `border-default`로 구분하고 그림자는 보조로 둘지 정한다. Dialog, Menu도 이 결정을 따른다.
13. **Dialog**: 포커스 가두기와 되돌리기, 스크롤 잠금, 등장·퇴장.
14. **Menu**: 위치 계산과 컬렉션, typeahead를 합친다.
15. **Phase 1 마무리**: spec 이슈 없이 `ready-for-human` 티켓 하나로 Button, Switch, Dialog를 스크린 리더로 체험한다([아키텍처](./architecture.md)의 "품질"). Button, Switch, Dialog 스펙이 끝나면 시작할 수 있다. `/retro`와 의존성 올리기는 [워크플로우](./workflow.md)의 "Phase를 마칠 때"를 따른다.

## Figma 연동 단계

1. **토큰 내보내기 플러그인**: Variables를 DTCG JSON으로 바꾸고, PR을 여는 workflow를 실행한다([ADR-0007](./adr/0007-plugin-dispatches-sync-workflow.md)).
2. ~~**Drift 검사**: CI에서 Figma와 코드를 비교한다(플러그인이 내보낸 스냅샷 기준).~~ 취소: 토큰 JSON이 곧 플러그인이 내보낸 스냅샷이라 비교할 대상이 따로 없다(Phase 0 스펙 7 참고).
3. ~~**컴포넌트 명세 일치 검사**: Figma 컴포넌트의 property/variant와 React props 타입을 비교한다.~~ 보류: 필요해지면 다시 본다. prop은 자주 바뀌지 않고, Figma property 이름을 코드와 글자 그대로 맞추므로 이름이 어긋나면 ④의 template에서 드러난다. Figma 컴포넌트의 property를 고칠 때 그 컴포넌트의 template도 함께 고친다([아키텍처](./architecture.md)의 "Figma 컴포넌트 이름").
4. **Code Connect** (완료, spec: [#234](https://github.com/gyeol-ui/gyeol-ui/issues/234)): Dev Mode에서 gyeol-ui 컴포넌트 코드가 보이게 한다. Professional은 라이브러리 1개, 프레임워크 1개로 제한된다. Button 스펙 다음 스펙(Phase 1 스펙 4)에서 도입하고 Button Code Connect template을 첫 예로 만든다. 그 뒤 스펙부터는 코드 티켓이 Code Connect template을 함께 더한다.
5. **MCP + Claude Code 코드 생성**: Figma 화면을 gyeol-ui 컴포넌트로 조립한 코드로 만들고, 그 결과를 검증한다.
6. **`LIBRARY_PUBLISH` webhook**: Figma에서 라이브러리를 배포하면 동기화 작업이 자동으로 시작된다.
