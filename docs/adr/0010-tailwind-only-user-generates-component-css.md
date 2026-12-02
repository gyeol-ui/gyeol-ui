# 컴포넌트는 Tailwind 사용자만 지원하고, 컴포넌트 CSS는 사용자의 Tailwind가 생성한다

`@gyeol-ui/react`는 미리 빌드한 CSS를 내보내지 않는다. 컴포넌트는 Tailwind 유틸리티를 정적 문자열로 쓰고, 사용자는 `@gyeol-ui/react/tailwind.css`(`@source "./dist";`)를 import해 자기 Tailwind가 그 클래스를 생성하게 한다. 사용자의 `className`은 `tailwind-merge`로 병합한다. 그래서 컴포넌트를 쓰려면 Tailwind v4와 `@gyeol-ui/tailwind`가 필요하고, 이 테마가 비운 Tailwind 기본값(색, 간격, 모서리)의 제약이 사용자 앱 전체에 걸린다. 처음에는 Tailwind를 쓰지 않는 사용자를 위해 미리 빌드한 CSS도 함께 내려 했다. 하지만 두 경로를 함께 유지하면 테스트, 문서, `className` 덮어쓰기 규칙이 두 벌이 되고, Tailwind 사용자가 미리 빌드한 CSS를 함께 import하면 규칙이 중복되고 우선순위가 뒤집힌다. HeroUI 3.2, daisyUI 5, shadcn/ui도 Tailwind를 쓰지 않는 사용자를 지원하지 않는다(2026-12 확인).

## 검토한 대안

- **미리 빌드한 CSS를 함께 내기(Radix Themes, Mantine 방식)**: Tailwind 없이도 쓸 수 있다. 하지만 Tailwind 사용자가 함께 import하면 토큰 블록과 유틸리티가 두 벌이 된다. Vite, webpack, `@tailwindcss/postcss` 모두 이 중복을 합치지 않았다. 또 라이브러리 CSS의 레이어가 나중에 선언되면 사용자의 `utilities`를 이긴다. 사용자가 미리 `@layer` 순서를 선언하지 않는 한 `className`으로 덮어쓸 수 없다.
- **의미 클래스를 `@apply`로 정의(HeroUI 방식)**: 기본 스타일을 `@layer components`에 두면 사용자 유틸리티가 병합 없이 이긴다. 하지만 컴포넌트 스타일이 TSX와 CSS 파일로 나뉘고, Figma와 맞춰 보는 클래스 이름이 코드에서 한 번 더 감춰진다.
- **커스텀 variant로 하위 레이어에 넣기(`@custom-variant gy (@layer gyeol);`, 클래스는 `gy:p-4`)**: 런타임 비용 없이 사용자 유틸리티가 항상 이긴다(Chromium에서 확인). 하지만 선례를 찾지 못했고, 모든 클래스에 접두사가 붙는다. 또 사용자의 기본 클래스 하나가 컴포넌트의 상태·반응형 변형까지 모두 덮는다.

## 결과

- `tailwind-merge`(8.8 kB, gzip)가 런타임 의존성이 되고 렌더마다 병합 비용이 든다. 토큰 범주를 더할 때 기본 설정이 새 클래스를 올바르게 병합하는지 확인해야 한다.
- 컴포넌트 클래스는 런타임에 조합할 수 없다. 스캔으로 찾을 수 있는 완전한 문자열이어야 한다.
- 사용자 Tailwind의 테마와 버전이 컴포넌트의 결과를 정한다. 지원하는 최소 버전은 `@gyeol-ui/tailwind`의 peer 범위로 관리한다.
- Tailwind를 쓰지 않는 사용자를 지원하려면 미리 빌드한 CSS와 그 덮어쓰기 규칙을 새로 설계해야 한다.
