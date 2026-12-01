# 아이콘 React 컴포넌트는 SVGR 없이 SVGO와 자체 생성기로 만든다

`@gyeol-ui/icons`는 Figma에서 내보낸 SVG를 SVGO로 정리하고, 정리한 결과의 요소 데이터를 짧은 자체 스크립트로 아이콘마다 TSX 파일에 넣는다. 렌더링은 공통 `createIcon` 하나가 맡는다. SVG를 React로 바꾸는 흔한 도구는 SVGR이지만, 마지막 릴리스가 8.1.0(2023-08)이고 아직 SVGO 3에 묶여 있다(SVGO 4로 옮기는 PR은 2024년부터 merge되지 않음). 또 Babel 기반이고 ESM 템플릿 이슈가 열려 있다. 공통 동작(`currentColor`, 기본 크기 `1em`, 기본 `aria-hidden`과 `label`, `forwardRef`)을 `createIcon` 한 곳에서 구현하고 테스트하려는 이유도 있다. Lucide, Octicons, Radix Icons도 SVGR 없이 자체 생성기를 쓴다(2026-12 확인).

## 검토한 대안

- **SVGR 8**: 템플릿과 플러그인 생태계가 있어 처음 만들기는 쉽다. 하지만 유지보수가 사실상 멈췄고, SVGO 3과 Babel 의존이 따라온다. 아이콘마다 생성된 컴포넌트에 공통 동작이 복제된다.

## 결과

- 생성 스크립트와 SVGO 설정은 이 저장소가 직접 유지한다. SVG 구조가 바뀌면(예: 새 요소 허용) 스크립트를 고쳐야 한다.
- 아이콘 하나의 모양은 데이터이고, 동작은 `createIcon`에만 있다. 동작을 바꿔도 아이콘을 다시 생성할 필요가 없다.
