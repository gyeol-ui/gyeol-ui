# 조사: Phase 1 컴포넌트에 쓸 수 있는 react-aria hooks와 그 DOM 구조

이슈 [#151](https://github.com/gyeol-ui/gyeol-ui/issues/151)의 조사 결과다. Phase 1 컴포넌트(Button, IconButton, Checkbox, Radio, Switch, TextField, Tabs, Dialog, Menu, Tooltip)마다 쓸 수 있는 `react-aria` hook과 `react-stately` hook, 그 hook이 전제하는 DOM 구조, hook이 맡는 일과 남기는 일을 적고, 같은 컴포넌트를 WAI-ARIA APG를 보며 직접 만들 때 필요한 것을 나란히 적는다. 추천 없이 사실만 적는다. 조사일은 2026-12-01이다.

## 조사한 버전과 소스

| 대상 | 버전 | 소스 기준 |
| --- | --- | --- |
| React Aria (hooks) | `react-aria@3.53.1` (npm 최신, 2026-10-09 배포) | [`adobe/react-spectrum@react-aria-components@1.22.1`](https://github.com/adobe/react-spectrum/tree/react-aria-components@1.22.1) (커밋 `740c6c5`) |
| React Stately | `react-stately@3.51.0` (npm 최신) | 위와 같은 태그. `react-aria@3.53.1`이 `react-stately`를 정확히 `3.51.0`으로 의존한다 |
| 공식 hooks 예제 | 저장소의 `starters/hooks/src/*.tsx` | 위와 같은 태그. 문서의 hook 페이지(`useCheckbox.mdx` 등)가 이 파일을 예제로 보여 준다 |
| 비교용 Base UI | `@base-ui/react@1.9.0` | [`mui/base-ui@v1.9.0`](https://github.com/mui/base-ui/tree/v1.9.0) |
| WAI-ARIA APG | 버전 표기 없음. 2026-12-01에 읽은 웹 페이지 | [APG Patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) |

아래에서 `RS`는 `https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/`, `RA`는 그 아래 `packages/react-aria/src/`, `ST`는 `packages/react-stately/src/`, `HK`는 `starters/hooks/src/`를 줄인 이름이다. 링크는 모두 위 태그에 고정되어 있다.

## 요약 표

| 컴포넌트 | react-aria hook | react-stately hook | hook이 전제하는 DOM | 컬렉션 필요 |
| --- | --- | --- | --- | --- |
| Button, IconButton | `useButton` | 없음 | 요소 하나. 요소 종류(`elementType`)를 hook 호출 때 알아야 한다 | 아니오 |
| Checkbox | `useCheckbox` | `useToggleState` | `<label>` 안에 숨긴 네이티브 `<input type="checkbox">`. role과 상태는 input이 가진다 | 아니오 |
| Switch | `useSwitch` | `useToggleState` | Checkbox와 같고 input에 `role="switch"` | 아니오 |
| Radio | `useRadioGroup`, `useRadio` | `useRadioGroupState` | 그룹 요소 안에 숨긴 네이티브 `<input type="radio">`들. 화살표 키 이동이 DOM에서 radio input을 찾는다 | 아니오 |
| TextField | `useTextField` | 없음 | `label`, `input`(또는 `textarea`), 설명, 오류 요소가 각각 하나 | 아니오 |
| Tabs | `useTabList`, `useTab`, `useTabPanel` | `useTabListState` | tablist 요소, tab 요소들, 선택된 탭의 panel 하나 | 예 |
| Dialog | `useDialog`, `useModalOverlay`, `useOverlayTrigger` + `Overlay` 컴포넌트 | `useOverlayTriggerState` | 포털 안의 modal 요소와 dialog 요소(같은 요소여도 된다), 선택적인 underlay | 아니오 |
| Menu | `useMenuTrigger`, `useMenu`, `useMenuItem`, `useMenuSection`, `useSubmenuTrigger`, `usePopover` + `Overlay`, `DismissButton` | `useMenuTriggerState`, `useTreeState`, `useSubmenuTriggerState` | 포털 안의 popover 요소와 menu 요소, 항목 요소들 | 예 |
| Tooltip | `useTooltipTrigger`, `useTooltip`, `useOverlayPosition` + `Overlay` | `useTooltipTriggerState` | 트리거 요소와 포털 안의 tooltip 요소 | 아니오 |

모든 hook이 [`react-aria/package.json`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/package.json)의 공개 서브패스(`react-aria/useCheckbox` 등)로 export된다. 단, 아래에 적은 애니메이션 hook과 컬렉션 일부는 `react-aria/private/...` 경로에만 있다.

## 모든 컴포넌트에 공통인 사실

### React 18 지원

- peer는 `react`, `react-dom` 모두 `^16.8.0 || ^17.0.0-rc.1 || ^18.0.0 || ^19.0.0-rc.1`이다(npm `react-aria@3.53.1`의 `peerDependencies`).
- react-spectrum CI 설정 [`.circleci/config.yml`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/.circleci/config.yml)에 `install-16`, `install-17`, `install-18`과 `test-16`, `test-17`, `test-18` job이 있다.
- 버전에 따라 갈리는 코드가 소스에 있다. 예: [`RA/interactions/useFocusable.tsx` L208](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/interactions/useFocusable.tsx#L208) `parseInt(React.version, 10) < 19 ? child.ref : child.props.ref`, [`RA/collections/CollectionBuilder.tsx` L112-115](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/collections/CollectionBuilder.tsx#L112-L115)는 `React.useSyncExternalStore`가 없으면 `use-sync-external-store` shim을 쓴다.

### 의존성과 번들 크기

- `react-aria@3.53.1`의 dependencies: `@internationalized/date`, `@internationalized/number`, `@internationalized/string`, `@react-types/shared`, `@swc/helpers`, `aria-hidden`, `clsx`, `react-stately@3.51.0`, `use-sync-external-store`. `"sideEffects": false`.
- 설치 크기(`npm i` 뒤 `du -sh`): `react-aria` 37M, `react-stately` 9.8M, `@internationalized` 1.9M. 패키지 안에 cjs, esm, 타입, 로캘 파일이 모두 들어 있어서 큰 것이고, 번들에 들어가는 양과는 다르다.
- 번들 크기는 직접 쟀다. esbuild 0.28.2로 아래 hook만 export하는 진입 파일을 `--bundle --minify --format=esm`, `react`/`react-dom` external, `process.env.NODE_ENV="production"`으로 묶었다. 실제 컴포넌트 코드는 넣지 않았으므로 hook과 그 의존성만의 크기다. 컴포넌트끼리 공유하는 코드(`usePress`, `useFocusable`, `mergeProps` 등)가 많아 합계는 각 줄의 합보다 훨씬 작다.

| 묶음 | minified | gzip |
| --- | ---: | ---: |
| Button: `useButton` | 26.6 KB | 9.4 KB |
| Checkbox: `useCheckbox`, `useToggleState`, `VisuallyHidden` | 36.0 KB | 12.5 KB |
| Switch: `useSwitch`, `useToggleState` | 34.2 KB | 11.9 KB |
| Radio: `useRadioGroup`, `useRadio`, `useRadioGroupState` | 44.2 KB | 15.0 KB |
| TextField: `useTextField` | 22.7 KB | 8.2 KB |
| Tabs: tabs hooks, `useTabListState`, `CollectionBuilder`, `Collection` | 88.9 KB | 27.5 KB |
| Dialog: `useDialog`, `useModalOverlay`, `useOverlayTrigger`, `Overlay`, `useOverlayTriggerState` | 45.2 KB | 15.0 KB |
| Menu: menu hooks, `usePopover`, `Overlay`, `DismissButton`, `useMenuTriggerState`, `useTreeState`, `CollectionBuilder`, `Collection` | 143.3 KB | 45.7 KB |
| Tooltip: `useTooltipTrigger`, `useTooltip`, `useOverlayPosition`, `Overlay`, `useTooltipTriggerState` | 46.1 KB | 15.9 KB |
| 위 전부를 한 번에 | 167.8 KB | 53.4 KB |

- Menu 묶음에는 30개 넘는 로캘의 번역 문구가 들어 있다(번들에 `ko-KR`, `ar-AE` 같은 키가 있다. 나머지 묶음에는 없다). 문서 [`frameworks.mdx` L77](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/dev/s2-docs/pages/react-aria/frameworks.mdx#L77)은 "By default, React Aria includes localized strings for 30+ languages"라고 적고, 쓰는 로캘만 남기는 번들러 플러그인 `@react-aria/optimize-locales-plugin`을 안내한다. 이 플러그인은 앱의 번들러에 거는 것이라 라이브러리가 대신 설정할 수 없다.
- `sideEffects: false`이지만 모듈을 불러올 때 전역을 바꾸는 코드가 하나 있다. [`RA/collections/Hidden.tsx` L31](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/collections/Hidden.tsx#L31)이 `HTMLTemplateElement.prototype`의 `firstChild`, `appendChild`, `removeChild`, `insertBefore`를 덮어쓴다(주석: React가 `<template>` hydration을 이해하지 못하는 문제 우회). `CollectionBuilder`를 쓰는 Tabs, Menu에서 들어온다.

### State Attribute는 hook이 주지 않는다

- hook은 aria 속성과 이벤트 핸들러, id만 돌려준다. `data-*`는 공식 hooks 예제가 hook의 상태 값으로 직접 붙인다. 예: [`HK/Checkbox.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Checkbox.tsx)의 `data-selected={isSelected || undefined}`, `data-indeterminate`, `data-readonly`, `data-invalid`.
- 그래서 gyeol-ui의 State Attribute 이름(`data-checked`, `data-active`, `data-highlighted` 등)은 hook과 충돌하지 않는다. 대신 모두 우리가 붙여야 한다.
- 컬렉션 항목에는 내부용 `data-collection`, `data-key`가 붙는다([`RA/menu/useMenuItem.ts` L362-363](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/menu/useMenuItem.ts#L362-L363)).
- 포커스 링(`isFocusVisible`)과 hover는 `useFocusRing`, `useHover`로 따로 받는다. 누름 상태는 `useButton` 등이 `isPressed`로 돌려준다.

### `render` prop과 맞물리는 방식

- hook은 props 객체를 돌려줄 뿐 요소를 그리지 않는다. 그래서 Part가 hook의 props를 `render`로 받은 요소에 합쳐 넘기는 구조는 그대로 된다. 합칠 때는 `mergeProps`(핸들러는 `chain`, `className`은 `clsx`, `style`은 덮어쓰기)를 쓸 수 있다. 자세한 병합 규칙은 [#131 조사](https://github.com/gyeol-ui/gyeol-ui/blob/research/component-api-patterns/docs/research/component-api-patterns.md)에 있다.
- 걸리는 곳은 hook이 요소 종류를 미리 알아야 하는 경우다. `useButton`은 `elementType`(기본 `'button'`)에 따라 다른 props를 만든다([`RA/button/useButton.ts` L198-222](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/button/useButton.ts#L198-L222)). `'button'`이면 `type`, `disabled`, `form*`을, 아니면 `role="button"`, `aria-disabled`, (`a`면) `href`를 준다. `render`로 `<a>`나 `<div>`를 넘기면 Part가 그 사실을 알 방법이 없으므로, 별도 prop으로 받거나 렌더 뒤 DOM을 보고 판단해야 한다. Base UI는 `nativeButton` prop으로 받는다([`CheckboxRoot.tsx` L67](https://github.com/mui/base-ui/blob/v1.9.0/packages/react/src/checkbox/root/CheckboxRoot.tsx#L67)).
- `useTextField`도 `inputElementType`(`'input' | 'textarea'`)을 받는다([`RA/textfield/useTextField.ts` L146](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/textfield/useTextField.ts#L146)).

### 컬렉션(Tabs, Menu)

- `useTabListState`, `useTreeState`는 `collection`(또는 `children`/`items`로부터 만든 컬렉션)을 받아야 한다. 컬렉션은 항목의 key, 순서, 텍스트(typeahead용), 비활성 여부를 담는다.
- 컬렉션을 만드는 방법은 두 가지다.
  - 예전 방식: `react-stately`의 `useCollection`이 `children`을 렌더하지 않고 읽어서 만든다([`ST/collections/useCollection.ts` L30-45](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-stately/src/collections/useCollection.ts#L30-L45)). `children`은 `react-stately`의 `Item`, `Section` 같은 데이터용 요소여야 한다.
  - 지금 방식: `react-aria/CollectionBuilder`의 `CollectionBuilder`, `createLeafComponent`, `createBranchComponent`. `CollectionBuilder`는 `content`를 `<Hidden>`(`<template>`) 안에 한 번 더 렌더해서 컬렉션을 만들고, 그 결과를 render 함수에 넘긴다([`RA/collections/CollectionBuilder.tsx` L45-77](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/collections/CollectionBuilder.tsx#L45-L77)). 사용자가 `<Tabs.Tab>`을 자식으로 쓰는 Compound Component 모양과 맞는 쪽은 이 방식이다.
- 공식 hooks 예제는 지금 방식을 쓰면서 RAC와 private 경로를 import한다. [`HK/Tabs.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Tabs.tsx)와 [`HK/Menu.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Menu.tsx)가 `Collection`을 `react-aria-components/Collection`에서, `ItemNode`를 `react-aria/private/collections/BaseCollection`에서 가져온다. `Collection` 자체는 `react-aria/Collection`으로도 공개되어 있다([`exports/Collection.ts`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/exports/Collection.ts)). `ItemNode`는 private 경로에만 있다. `react-aria`의 `exports`에 `./private/*`를 막는 항목은 없어 import는 된다(RAC는 `"./private/*": null`로 막는다).
- 이 방식에서는 항목 컴포넌트가 숨긴 트리에서 한 번, 실제 트리에서 한 번 렌더된다(`createLeafComponent`의 render 함수가 실제 트리에서 부르는 쪽이다).

### 배치 값과 `data-side`/`data-align`

- `useOverlayPosition`(그리고 이것을 부르는 `usePopover`)은 `placement: PlacementAxis | null`을 돌려준다([`RA/overlays/useOverlayPosition.ts` L162](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/useOverlayPosition.ts#L162), L411). 타입은 `'top' | 'bottom' | 'left' | 'right' | 'center'`(L48-50)이다. 값은 뒤집기(flip)를 반영한 실제 주축 방향이다([`RA/overlays/calculatePosition.ts` L468](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/calculatePosition.ts#L468), L618-638).
- 입력 `placement`의 `start`/`end`는 계산 전에 `translateRTL`로 `left`/`right`로 바뀐다(L281). 그래서 돌려받는 값은 항상 물리 방향이다. Base UI의 `data-side`는 `'top' | 'bottom' | 'left' | 'right' | 'inline-end' | 'inline-start'`이고 논리 방향을 요청했으면 논리 방향으로 돌려준다([`useAnchorPositioning.ts` L41-67](https://github.com/mui/base-ui/blob/v1.9.0/packages/react/src/internals/useAnchorPositioning.ts#L41-L67)).
- 교차축 정렬(Base UI의 `data-align`: `'start' | 'center' | 'end'`)은 돌려주지 않는다. `PositionResult`에 `crossPlacement`가 없다(`calculatePosition.ts` L69-76). 교차축은 뒤집지 않으므로 요청한 값에서 구할 수는 있지만, 경계에 밀려 이동(shift)한 경우는 알 수 없다.
- 공식 예제 [`HK/Tooltip.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Tooltip.tsx)는 `data-placement={placement}`로 그대로 붙이고, RAC `Popover`도 `@selector [data-placement="left | right | top | bottom"]`로 문서화한다([`Popover.tsx` L130-134](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria-components/src/Popover.tsx#L130-L134)).
- `overlayProps.style`에는 `position: absolute`, 좌표, `maxHeight`와 함께 `zIndex: 100000`이 들어 있다([`useOverlayPosition.ts` L400-410](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/useOverlayPosition.ts#L400-L410)). 배치 계산은 자체 구현(`calculatePosition.ts`)이고 Floating UI를 쓰지 않는다.
- `arrowProps`는 `aria-hidden="true"`, `role="presentation"`, `style.left/top`을 준다(L413-420).

### 등장·퇴장 애니메이션

- 공개 hook에는 애니메이션 상태를 관리하는 장치가 없다. 대신 애니메이션 중임을 알려 주는 입력이 있다.
  - `useDialog`의 `isEntering`: 등장 애니메이션이 끝날 때까지 포커스를 옮기지 않는다([`RA/dialog/useDialog.ts`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/dialog/useDialog.ts) `AriaDialogProps`).
  - `useModalOverlay`의 `isEntering`: 끝날 때까지 바깥을 숨기지 않는다.
  - `Overlay`의 `isExiting`: 퇴장 중에는 포커스 가두기를 푼다([`RA/overlays/Overlay.tsx` L78](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/Overlay.tsx#L78)).
- RAC가 쓰는 `useEnterAnimation`, `useExitAnimation`은 [`RA/utils/animation.ts`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/utils/animation.ts)에 있고 `react-aria/private/utils/animation`으로만 export된다. 동작은 Base UI의 `data-starting-style`/`data-ending-style`과 비슷하다. 등장은 처음에 `isEntering = true`였다가 요소의 `getAnimations()`가 모두 끝나면 `false`가 된다. 퇴장은 `isOpen`이 `false`가 되면 `'exiting'` 상태로 두고 애니메이션이 끝나면 `'closed'`로 바꿔 언마운트하게 한다(L67-103). 애니메이션이 없거나 JSDOM이면 바로 끝낸다(L117-121).
- RAC는 이 값을 `data-entering`/`data-exiting`으로 낸다([`Popover.tsx` L138-146](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria-components/src/Popover.tsx#L138-L146)).

### 오버레이가 공통으로 쓰는 것

- `Overlay` 컴포넌트는 `createPortal`로 `document.body`(또는 `PortalProvider`가 준 곳)에 그리고, `FocusScope restoreFocus`로 감싼다([`Overlay.tsx` L60-92](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/Overlay.tsx#L60-L92)). 포커스 가두기(`contain`)는 안쪽에서 `useDialog`나 `useModalOverlay`가 `useOverlayFocusContain()`을 부르면 켜진다.
- `FocusScope`는 앞뒤에 `<span data-focus-scope-start hidden>`, `<span data-focus-scope-end hidden>`을 그린다([`RA/focus/FocusScope.tsx` L205-207](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/focus/FocusScope.tsx#L205-L207)). 포털 안에 Part가 아닌 DOM이 두 개 더 생긴다.
- `useOverlay`는 바깥 클릭(`useInteractOutside`), Escape, 선택적 blur 닫기를 맡고, 여러 오버레이가 겹치면 맨 위만 닫는다. 돌려주는 `underlayProps`는 빈 객체다([`RA/overlays/useOverlay.ts` L178](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/useOverlay.ts#L178)). 그래서 Backdrop은 Popup의 부모일 필요가 없다.
- `usePreventScroll`은 `document.documentElement`에 `overflow: hidden`과 (지원하면) `scrollbar-gutter: stable`을 걸고, iOS Safari는 따로 처리한다([`RA/overlays/usePreventScroll.ts`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/usePreventScroll.ts) L47-147).
- `ariaHideOutside(targets, {shouldUseInert: true})`는 바깥 요소에 `inert`를 걸고, `inert`를 지원하지 않으면 `aria-hidden`을 건다([`RA/overlays/ariaHideOutside.ts` L19, L54-66](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/ariaHideOutside.ts#L54-L66)).

## 컴포넌트별

### Button, IconButton

- hook: `useButton(props, ref)` → `{buttonProps, isPressed}`. 상태 hook은 없다. 토글 버튼은 `useToggleButton`이 따로 있다.
- DOM: 요소 하나. Part 하나가 요소 하나를 그리는 규칙과 맞는다.
- hook이 맡는 것: `usePress`로 마우스, 터치, 키보드 누름을 통일하고(누른 채 밖으로 나가면 취소 등), `useFocusable`로 포커스와 `autoFocus`, 네이티브가 아닐 때 `role="button"`, `tabIndex`, Space/Enter 활성화, `aria-disabled`를 준다([`useButton.ts` L177-258](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/button/useButton.ts#L177-L258)).
- 남는 것: `data-disabled` 같은 State Attribute, `render`로 바꾼 요소 종류를 hook에 알리는 방법(위 공통 사항), IconButton의 접근 가능한 이름(`aria-label` 필수 여부)은 hook이 강제하지 않는다.
- APG [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/): `role="button"`, Space와 Enter로 활성화, 접근 가능한 이름, 쓸 수 없으면 `aria-disabled="true"`, 토글이면 `aria-pressed`. 네이티브 `<button>`이면 대부분 브라우저가 해 준다. hook이 더해 주는 것은 주로 누름 상태와 터치·포인터 처리의 일관성이다.

### Checkbox

- hook: `useCheckbox(props, state, inputRef)`, 상태는 `useToggleState(props)`. `useCheckbox`는 `useToggle`을 부른다.
- DOM: role과 상태를 가진 것은 네이티브 `<input type="checkbox">`다. `inputProps`에 `type: 'checkbox'`, `checked`, `aria-invalid`, `aria-readonly`, `aria-describedby`, 포커스·누름 핸들러가 들어 있다([`RA/toggle/useToggle.ts` L199-224](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/toggle/useToggle.ts#L199-L224)). `indeterminate`는 effect에서 input의 DOM 속성으로 넣는다([`RA/checkbox/useCheckbox.ts` L82-88](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/checkbox/useCheckbox.ts#L82-L88)). 반환에 `descriptionProps`, `errorMessageProps`도 있다.
- 공식 예제 구조([`HK/Checkbox.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Checkbox.tsx)): `<div>` > `<label {...labelProps} data-selected …>` > (`<VisuallyHidden elementType="span"><input {...inputProps}/></VisuallyHidden>`, 표시용 `<div class="indicator">`, 라벨 텍스트). 라벨 클릭은 `labelProps`의 `usePress`가 처리하고, 키보드는 input이 받는다.
- Base UI와 반대다. Base UI `Checkbox.Root`는 `<span role="checkbox" aria-checked>`가 포커스와 role을 가지고, 옆에 `aria-hidden`, `tabIndex: -1`인 숨긴 input을 형제로 둔다([`CheckboxRoot.tsx` L195-210, L292-300, L397-404](https://github.com/mui/base-ui/blob/v1.9.0/packages/react/src/checkbox/root/CheckboxRoot.tsx#L292-L300)). Base UI의 Root도 요소를 둘(span과 input) 그린다. Switch, Radio도 같다(`SwitchRoot.tsx`, `RadioRoot.tsx`의 JSDoc "Renders a `<span>` element and a hidden `<input>` beside.").
- Part와 맞물리는 점: react-aria를 쓰면 접근성 트리에 보이는 요소는 숨긴 input이고 `Root`나 `Indicator`가 그리는 보이는 요소에는 role이 없다. 그래서 `Root`의 `render`로 요소를 바꿔도 접근성 의미는 그대로지만, Root가 그리는 요소 외에 `VisuallyHidden` span과 input이 더 생긴다. 포커스 링은 input에서 `useFocusRing`으로 받아 보이는 요소에 속성으로 옮겨야 한다.
- hook이 맡는 것: 체크 토글, 라벨 누름, 폼 제출용 `name`/`value`/`form`, 폼 reset 시 기본값 복원(`useFormReset`), 검증(`validationBehavior: 'aria' | 'native'`), indeterminate DOM 속성, 설명·오류 id 연결.
- 남는 것: State Attribute(`data-checked`/`data-unchecked`, `data-indeterminate`, `data-disabled`, `data-readonly`, `data-required`, `data-invalid`), 시각 표시, 숨김 스타일.
- APG [Checkbox](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/): `role="checkbox"`, Space로 상태 변경, `aria-checked`가 `true`/`false`/`mixed`, 접근 가능한 이름(내용, `aria-labelledby`, `aria-label`), 그룹에 라벨이 있으면 `role="group"`과 `aria-labelledby`, 설명은 `aria-describedby`. 네이티브 input을 쓰면 Space 처리와 `checked`가 브라우저 몫이 되고 `mixed`는 `indeterminate` 속성으로 대신한다.

### Switch

- hook: `useSwitch(props, state, ref)`, 상태는 `useToggleState`. `useToggle`의 결과에 `role: 'switch'`, `checked`만 더한다([`RA/switch/useSwitch.ts` L60-74](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/switch/useSwitch.ts#L60-L74)).
- DOM: Checkbox와 같다. 숨긴 `<input type="checkbox" role="switch">`를 `<label>`이 감싼다([`HK/Switch.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Switch.tsx)). `Thumb` 같은 Part는 표시용 요소일 뿐 hook과 무관하다.
- 맡는 것과 남는 것: Checkbox와 같다(indeterminate만 없다).
- APG [Switch](https://www.w3.org/WAI/ARIA/apg/patterns/switch/): `role="switch"`, Space로 전환(Enter는 선택), `aria-checked` `true`/`false`. HTML checkbox로 만든 스위치는 "uses the HTML `checked` attribute instead of the `aria-checked` property". 라벨이 있는 묶음은 `group`이나 `fieldset`/`legend`.

### Radio

- hook: 그룹에 `useRadioGroup(props, state)`, 항목에 `useRadio(props, state, ref)`, 상태는 `useRadioGroupState`.
- DOM: 그룹 요소에 `role="radiogroup"`, `aria-orientation`, `aria-invalid`, `aria-required` 등([`RA/radio/useRadioGroup.ts` L154-168](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/radio/useRadioGroup.ts#L154-L168)). 항목은 숨긴 네이티브 `<input type="radio">`(`name`은 그룹이 `useId`로 만든다)([`RA/radio/useRadio.ts` L175-191](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/radio/useRadio.ts#L175-L191)). 예제는 Checkbox처럼 `<label>`이 `VisuallyHidden` input과 표시 요소를 감싼다([`HK/RadioGroup.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/RadioGroup.tsx)).
- DOM 의존: 화살표 키 이동이 `TreeWalker`로 그룹 안의 `HTMLInputElement`이면서 `type === 'radio'`인 노드를 찾는다([`useRadioGroup.ts` L92-118](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/radio/useRadioGroup.ts#L92-L118)). 네이티브 radio input이 아닌 요소(예: Base UI처럼 `span role="radio"`)로 바꾸면 키보드 이동이 동작하지 않는다.
- hook이 맡는 것: 화살표 키 이동과 선택(RTL에서 좌우 반전, 끝에서 처음으로 순환), roving tabindex(선택된 항목 또는 마지막 포커스 항목만 `tabIndex=0`, [`useRadio.ts` L143-154](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/radio/useRadio.ts#L143-L154)), 폼 `name`/reset/검증, 그룹 라벨·설명·오류 id.
- 남는 것: State Attribute, 표시.
- APG [Radio Group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/): `radiogroup` 안의 `radio`, `aria-checked`, 그룹과 항목의 라벨, Tab은 선택된 항목(없으면 첫 항목)으로 들어오고, Space로 선택, 화살표로 이동하면서 선택하고 끝에서 순환. 네이티브 radio input은 같은 `name`이면 브라우저가 화살표 이동과 하나만 선택을 해 준다(브라우저마다 순환 등 세부는 다를 수 있다).

### TextField

- hook: `useTextField(props, ref)`. 상태 hook은 없다. 안에서 `useField`로 라벨, 설명, 오류 id를 만든다([`RA/textfield/useTextField.ts` L211-276](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/textfield/useTextField.ts#L211-L276)).
- DOM: `labelProps`, `inputProps`, `descriptionProps`, `errorMessageProps`가 각각 요소 하나에 대응한다. Part(`Root`, `Label`, `Input`, `Description`, `Error`)와 하나씩 맞는다. 공식 예제는 `<div>` 안에 `label`, `input`, 설명, 오류를 형제로 둔다([`HK/TextField.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/TextField.tsx)).
- hook이 맡는 것: 라벨·설명·오류의 id 연결, `aria-invalid`, 검증(`validationBehavior`), 폼 reset, `enterKeyHint`의 React 16 대응(L252), IME 조합 중 이벤트 처리는 이 hook 범위 밖이다(아래 미확인 참고).
- 남는 것: State Attribute, Root 요소(hook이 props를 주지 않는다).
- APG: TextField에 해당하는 APG 패턴은 없다. 네이티브 `<input>`과 `<label for>`, `aria-describedby`, `aria-invalid`로 충분하다.

### Tabs

- hook: `useTabList(props, state, ref)`, `useTab({key}, state, ref)`, `useTabPanel(props, state, ref)`, 상태는 `useTabListState`. 컬렉션이 필요하다(위 공통 사항).
- DOM: tablist 요소에 `role="tablist"`, `aria-orientation`([`RA/tabs/useTabList.ts` L85-92](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/tabs/useTabList.ts#L85-L92)). 각 tab에 `role="tab"`, `aria-selected`, `aria-controls`(선택된 탭만), `tabIndex`([`RA/tabs/useTab.ts` L90-99](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/tabs/useTab.ts#L90-L99)). panel에 `role="tabpanel"`, `aria-labelledby`(선택된 탭), 안에 포커스할 요소가 없으면 `tabIndex=0`([`RA/tabs/useTabPanel.ts` L34-58](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/tabs/useTabPanel.ts#L34-L58)). `aria-labelledby`는 `props.id`와 상관없이 항상 선택된 탭을 가리키므로, 공식 예제는 선택된 panel 하나만 그리고 `key`로 다시 마운트한다([`HK/Tabs.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Tabs.tsx)).
- Part와 맞물리는 점: `Tabs.Root`(상태), `Tabs.List`, `Tabs.Tab`, `Tabs.Panel`로 나누면 `Tab`을 컬렉션 항목으로 등록해야 한다. 공식 예제처럼 `CollectionBuilder` + `createLeafComponent`를 쓰면 `Tab`이 숨긴 트리와 실제 트리에서 두 번 렌더되고, private 경로 `ItemNode`가 필요하다. `Panel`은 컬렉션에 들어가지 않으므로 각 `Panel`이 자기 `value`를 보고 선택 여부를 판단하는 구조로 만들 수 있다(RAC가 그렇게 한다. `useTabPanel`의 `id` prop).
- hook이 맡는 것: 화살표 키 이동(방향과 RTL 반영, `TabsKeyboardDelegate`), Home/End, 자동/수동 활성화(`keyboardActivation`, 자동이면 `selectOnFocus`), 비활성 탭 건너뛰기, 선택된 탭이 사라지면 다른 탭 선택([`ST/tabs/useTabListState.ts`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-stately/src/tabs/useTabListState.ts)), id 연결. `useSelectableCollection`을 쓰므로 typeahead도 기본으로 켜진다(`disallowTypeAhead` 기본 `false`, [`RA/selection/useSelectableCollection.ts` L162, L728-735](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/selection/useSelectableCollection.ts#L728-L735)). APG에는 탭 typeahead가 없다.
- 남는 것: `data-active`, `data-disabled`, `data-orientation` 같은 State Attribute, 선택 표시(Indicator) 위치 계산.
- APG [Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/): `tablist`/`tab`/`tabpanel`, tablist 라벨, `aria-controls`, `aria-selected`, panel의 `aria-labelledby`, 세로면 `aria-orientation="vertical"`. Tab으로 활성 탭에 들어오고 다시 Tab으로 panel로 나간다. 좌우(세로면 상하) 화살표로 이동하고 끝에서 순환, Home/End는 선택. 자동 활성화는 panel이 지연 없이 보일 때만 권한다. 포커스할 요소가 없는 panel은 `tabindex="0"`.

### Dialog

- hook: 트리거에 `useOverlayTrigger({type: 'dialog'}, state, ref)`, 모달 컨테이너에 `useModalOverlay(props, state, ref)`, 내용에 `useDialog(props, ref)`, 상태는 `useOverlayTriggerState`. 포털과 포커스 범위는 `Overlay` 컴포넌트가 맡는다.
- DOM: 공식 예제([`HK/Modal.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Modal.tsx)): `<Overlay>`(포털 + `FocusScope`) > `<div {...underlayProps}>` > `<div {...modalProps} ref>` > `<div {...dialogProps} ref>` > `<h3 {...titleProps}>`. `underlayProps`가 비어 있으므로 Backdrop을 Popup의 형제로 두는 Base UI 구조도 된다. `modalProps`와 `dialogProps`를 한 요소에 합쳐도 hook 쪽에서 막는 것은 없다(두 hook 모두 ref 하나만 받는다). `Overlay`가 `FocusScope`의 숨긴 span 두 개를 더 그린다.
- hook이 맡는 것:
  - 포커스 가두기와 복원: `Overlay`의 `FocusScope restoreFocus contain`. `contain`은 `useDialog`/`useModalOverlay` 안의 `useOverlayFocusContain()`이 켠다([`RA/overlays/useModalOverlay.ts` L83](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/useModalOverlay.ts#L83)).
  - 처음 포커스: 안에 포커스된 요소가 없으면 dialog 요소 자체에 포커스하고, iOS VoiceOver를 위해 500ms 뒤 다시 포커스한다([`useDialog.ts` L69-90](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/dialog/useDialog.ts#L69-L90)). APG가 권하는 "첫 포커스 요소로 이동"과 다르다. 특정 요소로 보내려면 그 요소에 `autoFocus`를 둔다.
  - 스크롤 잠금: `usePreventScroll`(L78-81).
  - 바깥 숨기기: `ariaHideOutside([ref.current], {shouldUseInert: true})`(L85-94). `isEntering`이면 끝날 때까지 미룬다.
  - 닫기: Escape(`isKeyboardDismissDisabled`로 끌 수 있다), 바깥 클릭(`isDismissable`, 기본 `false`), 겹친 오버레이는 맨 위만.
  - 제목 id: `titleProps.id`를 `aria-labelledby`로 연결하고, 제목도 `aria-label`도 없으면 개발 모드에서 경고한다.
  - `aria-modal`은 의도적으로 넣지 않는다. 주석: Safari iframe 버그 때문이며 바깥을 숨기므로 모달처럼 동작한다(L122-127).
- 남는 것: `data-open`/`data-closed`, `data-starting-style`/`data-ending-style`과 퇴장이 끝날 때까지 DOM에 남기기(공개 hook에 없다. 위 애니메이션 참고), `data-popup-open`(트리거), `Close` Part의 동작(상태의 `close()` 호출).
- APG [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/): 열리면 포커스를 안으로 옮긴다. Tab/Shift+Tab은 안에서 순환, Escape로 닫기, 닫으면 연 요소로 포커스 복원. `role="dialog"`, 조작에 필요한 요소는 모두 dialog의 자손, `aria-modal="true"`, `aria-labelledby` 또는 `aria-label`, 선택적으로 `aria-describedby`. 직접 만들면 포커스 순환, 복원, 바깥 inert, 스크롤 잠금(iOS 포함), 겹친 오버레이의 Escape 순서를 모두 구현해야 한다.

### Menu

- hook: 트리거에 `useMenuTrigger(props, state, ref)`, 목록에 `useMenu(props, state, ref)`, 항목에 `useMenuItem({key}, state, ref)`, 구역에 `useMenuSection`, 하위 메뉴 트리거에 `useSubmenuTrigger`, 떠 있는 컨테이너에 `usePopover`. 상태는 `useMenuTriggerState`, `useTreeState`(컬렉션 필요), `useSubmenuTriggerState`.
- DOM: 공식 예제([`HK/Menu.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Menu.tsx))는 메뉴 부분을 hook으로 만들고 트리거와 팝오버는 RAC의 `Button`, `Popover`를 가져다 쓴다. hook만으로 만든 팝오버 예제는 [`HK/Popover.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Popover.tsx)에 있다: `<Overlay>` > `<div {...underlayProps}>`, `<div {...popoverProps} ref>`(안에 `<svg {...arrowProps}>`, 앞뒤에 `<DismissButton>`). `DismissButton`은 스크린 리더용 숨긴 닫기 버튼이다([`RA/overlays/DismissButton.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/DismissButton.tsx)). Part로 보면 `Positioner` ← `popoverProps`(배치 style, 바깥 클릭/Escape), `Popup` ← `menuProps`(`role="menu"`), `Arrow` ← `arrowProps`, `Item` ← `menuItemProps`로 나눌 수 있다.
- 항목 role: 메뉴 전체의 `selectionMode`에 따라 `menuitem`/`menuitemradio`/`menuitemcheckbox`가 정해지고 선택 모드면 `aria-checked`([`RA/menu/useMenuItem.ts` L197-225](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/menu/useMenuItem.ts#L197-L225)). 한 메뉴 안에서 구역마다 모드를 다르게 하려면 항목마다 `selectionManager`를 넘겨야 한다(`AriaMenuItemProps.selectionManager`). RAC는 private `SelectionManager`를 상속한 `GroupSelectionManager`로 이것을 한다([`Menu.tsx` L423-492](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria-components/src/Menu.tsx#L423-L492)). Base UI처럼 `CheckboxItem`, `RadioItem`을 항목 단위로 섞는 구조는 hook 하나로 바로 나오지 않는다.
- hook이 맡는 것:
  - 트리거: Enter/Space/↓로 열고 첫 항목, ↑로 열고 마지막 항목에 포커스([`RA/menu/useMenuTrigger.ts` L80-108](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/menu/useMenuTrigger.ts#L80-L108)), `press`/`longPress` 트리거, `aria-haspopup`, `aria-expanded`, `aria-controls`.
  - 목록: 화살표 이동과 순환(`shouldFocusWrap` 기본 `true`), Home/End, typeahead(`useTypeSelect`, 컬렉션의 `textValue` 사용), 비활성 항목 건너뛰기([`RA/menu/useMenu.ts` L81-129](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/menu/useMenu.ts#L81-L129)).
  - 항목: 활성화(`onAction`), 선택 토글, 선택 뒤 닫기(`closeOnSelect`), hover 시 포커스, 단축키·설명 id.
  - 하위 메뉴: →/←로 열고 닫기(RTL 반영), hover 뒤 `delay`(기본 200ms)로 열기, 포인터가 하위 메뉴로 가는 동안 닫히지 않게 하는 `useSafelyMouseToSubmenu`([`RA/menu/useSubmenuTrigger.ts` L98, L282](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/menu/useSubmenuTrigger.ts#L282)).
  - 팝오버: 배치, 바깥 클릭·Escape 닫기, 스크롤 잠금, 바깥 inert(`isNonModal`이 아니면, [`RA/overlays/usePopover.ts` L87-145](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/overlays/usePopover.ts#L87-L145)), 포커스 복원(`Overlay`).
- 남는 것: 컬렉션 구성(위 공통 사항), `data-highlighted`, `data-checked`, `data-disabled`, `data-popup-open`, `data-open`/`data-closed`, `data-side`/`data-align`(교차축은 직접 구해야 한다), 애니메이션.
- APG [Menu Button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)과 [Menu and Menubar](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/): 트리거는 `role="button"`, `aria-haspopup="menu"`(또는 `true`), 열리면 `aria-expanded="true"`, 선택적으로 `aria-controls`. Enter/Space로 열고 첫 항목에 포커스, (선택) ↓는 첫 항목, ↑는 마지막 항목. 메뉴 안에서 ↑/↓ 이동(선택적 순환), Home/End, Enter로 활성화하고 닫기(하위 메뉴가 있으면 열기), Space는 체크·라디오 항목이면 닫지 않고 상태만 바꾼다, →는 하위 메뉴 열기, ←는 하위 메뉴 닫고 부모로, Escape는 닫고 연 곳으로 포커스, Tab은 메뉴를 모두 닫고 나간다, (선택) 글자 키로 typeahead. 항목 role은 `menuitem`, `menuitemcheckbox`, `menuitemradio`와 `aria-checked`, 구분선은 `separator`, 하위 메뉴 부모는 `aria-haspopup`과 `aria-expanded`.

### Tooltip

- hook: 트리거에 `useTooltipTrigger(props, state, ref)`, 툴팁 요소에 `useTooltip(props, state)`, 상태는 `useTooltipTriggerState`. 배치는 따로 `useOverlayPosition`을 부른다.
- DOM: 공식 예제([`HK/Tooltip.tsx`](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/starters/hooks/src/Tooltip.tsx)): 트리거는 자식 요소에 props를 넘기는 `FocusableProvider`(private 경로 `react-aria/private/interactions/useFocusable`)로 감싸고, 툴팁은 `<Overlay>` > `<div {...overlayProps} {...tooltipProps} data-placement={placement}>` 하나다. `Positioner`와 `Popup`을 나누면 `overlayProps`(배치)와 `tooltipProps`(`role="tooltip"`, hover 유지)를 각각 붙이면 된다.
- hook이 맡는 것:
  - 지연: 기본 `delay` 1500ms, `closeDelay` 500ms([`ST/tooltip/useTooltipTriggerState.ts` L53-54](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-stately/src/tooltip/useTooltipTriggerState.ts#L53-L54)). 모듈 전역 warm-up 상태(`globalWarmedUp`, L76)로 툴팁 사이를 빠르게 옮기면 바로 연다. 한 번에 툴팁 하나만 보인다.
  - 열기: hover(지연), 키보드 포커스(`isFocusVisible`일 때 즉시, [`RA/tooltip/useTooltipTrigger.ts` L52](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/tooltip/useTooltipTrigger.ts#L52)), `trigger: 'focus'`면 포커스만.
  - 닫기: 포인터·키 누름(`shouldCloseOnPress` 기본 `true`), Escape(L67), blur, hover 끝.
  - 툴팁 위에 hover하면 열린 채 유지(`useTooltip`의 `useHover`, [`RA/tooltip/useTooltip.ts` L37-46](https://github.com/adobe/react-spectrum/blob/react-aria-components@1.22.1/packages/react-aria/src/tooltip/useTooltip.ts#L37-L46)).
  - 열려 있을 때만 트리거에 `aria-describedby`(L149).
- 남는 것: 배치 연결, `data-popup-open`, `data-open`/`data-closed`, `data-side`/`data-align`, 애니메이션. 기본 지연 값(1500ms)은 Base UI 등과 다를 수 있으므로 우리 기본값을 정해야 한다.
- APG [Tooltip](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/): 페이지 첫머리에 "This design pattern is work in progress; it does not yet have task force consensus."라고 적혀 있다. 요구는 Escape로 닫기, 툴팁이 보이는 동안 포커스는 트리거에 남기, 포커스로 열었으면 blur로 닫기, 포인터로 열었으면 트리거나 툴팁 위에 있는 동안 유지, `role="tooltip"`, 트리거가 `aria-describedby`로 툴팁을 가리키기. 지연 시간은 정하지 않는다.

## 직접 구현과 hook 사용 비교

| 컴포넌트 | 직접 만들 때 주로 생기는 일(APG 기준) | hook이 덜어 주는 일 | hook을 쓸 때 생기는 일 |
| --- | --- | --- | --- |
| Button, IconButton | 네이티브 `<button>`이면 거의 없다. 다른 요소면 role, tabIndex, Space/Enter | 포인터·터치 누름 상태 통일 | `render` 요소 종류를 hook에 알려야 한다 |
| Checkbox, Switch | role과 `aria-checked`를 가진 요소, Space, 폼 연동용 숨긴 input | 폼 reset, 검증, 라벨 누름, indeterminate | role이 숨긴 input에 있다(Base UI와 반대). `VisuallyHidden` span과 input이 더 생긴다 |
| Radio | roving tabindex, 화살표 이동과 순환, RTL | 위 전부와 폼 연동 | 항목이 네이티브 radio input이어야 화살표 이동이 동작한다 |
| TextField | id 연결 | id 연결, 검증 | 거의 없다 |
| Tabs | roving tabindex, 방향·RTL별 화살표, Home/End, 자동/수동 활성화, id 연결 | 위 전부 | 컬렉션이 필요하다. `Tab`이 두 번 렌더된다. 공식 예제는 private 경로를 쓴다. typeahead가 기본으로 켜진다 |
| Dialog | 포커스 이동·순환·복원, 바깥 inert, 스크롤 잠금(iOS), Escape, 겹친 오버레이 순서 | 위 전부 | 처음 포커스가 dialog 요소 자체다. `aria-modal`이 없다. 퇴장 애니메이션은 private hook이거나 직접 만들어야 한다. `FocusScope` span 두 개 |
| Menu | 트리거 키, 화살표·Home/End·순환, typeahead, 체크·라디오 항목, 하위 메뉴(키, hover 지연, 포인터 안전 영역), 배치, 바깥 닫기, 포커스 복원 | 위 전부 | 컬렉션이 필요하다. 체크·라디오를 구역별로 섞으려면 `selectionManager`를 직접 다뤄야 한다. 번역 문구가 번들에 들어온다 |
| Tooltip | hover/포커스 열기, 지연, 툴팁 사이 warm-up, Escape, 툴팁 위 hover 유지, 배치 | 위 전부(배치는 `useOverlayPosition`) | 기본 지연이 1500ms다. warm-up 상태가 모듈 전역이다 |

## 확인하지 못한 것

- `CollectionBuilder` + `createLeafComponent`로 만든 `Tab`/`Item`에 `render` prop을 얹었을 때 숨긴 트리 렌더가 사용자의 `render` 함수를 부르는지, 부른다면 부작용이 없는지는 코드를 돌려 보지 않았다.
- `react-aria/private/...` 경로가 semver 보호를 받는지는 문서에서 찾지 못했다. 이름과 RAC가 같은 경로를 막는다는 사실만 확인했다.
- `useTextField`가 한국어 IME 조합 중 이벤트를 따로 다루는지 확인하지 않았다. [#131 조사](https://github.com/gyeol-ui/gyeol-ui/blob/research/component-api-patterns/docs/research/component-api-patterns.md)와 `architecture.md`의 "CJK IME 수정 사항"은 Combobox 등 RAC 수준의 이야기다.
- `modalProps`와 `dialogProps`를 한 요소에 합친 구성을 실제로 렌더해서 확인하지 않았다. 소스상 막는 코드가 없다는 사실만 적었다.
- `usePreventScroll`이 웹뷰(Android WebView, iOS WKWebView)에서 어떻게 동작하는지는 확인하지 않았다. iOS 분기는 `isIOS() && isWebKit()`으로 고른다.
- 번들 크기는 esbuild 한 가지로만 쟀고, `@react-aria/optimize-locales-plugin`을 건 크기는 재지 않았다.
- 네이티브 radio input의 화살표 이동이 브라우저마다 순환 여부 등에서 어떻게 다른지는 확인하지 않았다.
