# 컴포넌트는 Base UI 위에 만든다

ADR-0003을 대체한다. 동작이 있는 컴포넌트는 `@base-ui/react`의 컴포넌트를 감싸서 만들고, Base UI에 대응이 없는 것(Text/Heading)만 직접 만든다. Base UI의 공개 API는 이미 ADR-0002와 같은 Compound Component, `render` prop, State Attribute이고, State Attribute 이름, prop 어휘, Part 어휘도 Base UI를 따르기로 했으므로 감싸면 거의 그대로 통과시키고 스타일만 얹는다. 직접 구현은 학습에는 좋지만 Dialog의 포커스 가두기와 iOS 스크롤 잠금, Menu의 typeahead와 하위 메뉴 같은 동작을 브라우저마다 검증하는 비용이 크다. APG는 동작 테스트(APG 키보드 표 전부)와 Base UI 구현 읽기로 배운다.

## 검토한 대안

- **APG를 보며 직접 구현(ADR-0003)**: 위의 검증 비용 때문에 고르지 않았다.
- **`react-aria` hooks 위에 만들기**: hooks는 State Attribute를 주지 않아 모두 붙여야 한다. Tabs와 Menu는 컬렉션이 필요한데, compound 자식에 맞는 `CollectionBuilder`는 항목을 숨긴 트리에서 한 번 더 렌더하고 `react-aria/private/...` 경로를 쓴다. `useButton`은 `render`로 바꾼 요소 종류를 미리 알아야 한다.
- **Tabs, Menu, Dialog, Tooltip만 Base UI, 나머지는 직접 구현**: 직접 만든 Button을 `Menu.Trigger render={<Button />}`에 끼울 때 두 구현의 경계(`nativeButton`, `focusableWhenDisabled`)를 따로 맞춰야 한다. 기반이 하나여야 동작과 State Attribute가 어긋나지 않는다.
- ADR-0003이 Base UI를 기각한 이유(날짜 컴포넌트와 내장 가상화가 없음, Combobox의 한국어 IME 이슈, 번역 문구 없음)는 모두 Phase 2 이후 컴포넌트의 이야기라 Phase 1에는 해당하지 않는다.

## 결과

- 동작과 DOM은 Base UI를 따른다(예: Checkbox는 `span role="checkbox"`와 숨긴 input). 바꾸면 그 컴포넌트 스펙에 이유를 적는다.
- `@base-ui/react`는 `@gyeol-ui/react`의 `dependencies`이고 다시 export하지 않는다. Base UI의 major 변경은 우리의 breaking 변경이 될 수 있다.
- Phase 2 이후에도 기본은 Base UI다. Base UI에 없거나 막히는 컴포넌트만 그 Phase를 시작할 때 컴포넌트마다 `react-aria` 예외로 정한다. 그때 오버레이가 섞일 위험이 있다. `react-aria`의 `FocusScope`와 Base UI의 portal·FloatingTree는 오버레이 스택을 따로 관리하므로, 한쪽 Dialog 안에서 다른 쪽 Menu를 열면 포커스나 바깥 클릭 판정이 엇갈릴 수 있다(구조에서 나온 추정이고 확인하지 않았다). `react-aria` 예외를 처음 정할 때 실제로 렌더해서 확인한다.
- 번들이 `react-aria` hooks보다 크다(Phase 1 10개 기준 85.7KB 대 53.4KB, min+gzip). Base UI 쪽에는 위치 계산(Floating UI)이 들어 있다.
