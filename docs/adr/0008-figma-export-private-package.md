# Figma 형식 함수는 tokens의 공개 subpath가 아니라 private 패키지로 둔다

Figma 기본 export 파일 묶음을 읽고, 검증하고, 비교하고, 인코딩하는 함수는 배포하지 않는 private 패키지 `@gyeol-ui/figma-export`(`packages/figma-export`)에 둔다. 처음에는 `@gyeol-ui/tokens/figma` subpath로 공개하기로 했지만(#68), 이 함수를 쓰는 곳은 tokens 빌드, 토큰 내보내기 플러그인(private), `figma-sync` workflow로 모두 저장소 안이다. 배포되는 `@gyeol-ui/tokens` 안에 두면 토큰 값과 상관없이 Figma 형식 함수를 고칠 때마다 tokens의 버전이 오르고 CHANGELOG에 실린다. 사용자 개발자가 받는 것은 CSS 변수, TS 상수, 공개 토큰 목록뿐이므로, tokens의 버전은 토큰이 바뀔 때만 오르게 한다. 배포된 `@gyeol-ui/tokens@0.1.0`의 `exports`에는 `./figma`가 없어서, 다음 tokens 릴리스 전에 빼면 누구에게도 깨지는 변경이 아니다.

## 검토한 대안

- **`@gyeol-ui/tokens/figma` subpath 유지**: 패키지가 하나 적다. 하지만 저장소 안에서만 쓰는 함수가 공개 API가 되어, 고칠 때마다 tokens가 릴리스되고 한 번 나가면 지우는 것이 깨지는 변경이 된다.
- **공개 패키지 `@gyeol-ui/figma-export`**: tokens의 버전과는 분리된다. 하지만 바깥 사용자가 없는 함수에 배포, trusted publisher 등록, 버전 관리 비용을 쓰고, 공개 API라 형식을 바꾸기 어려워진다.

## 결과

- tokens는 빌드할 때만 이 함수를 쓰므로 `devDependencies`에 `@gyeol-ui/figma-export: workspace:*`를 둔다. figma-plugin은 tokens가 아니라 이 패키지에 의존한다. 둘 다 `dist`를 참조하고 turbo `^build`로 순서를 보장한다.
- `figma-sync` workflow는 의존성을 설치하지 않고 스크립트를 Node로 바로 돌린다. 스크립트가 같은 패키지의 `src`를 상대 경로로 읽도록 workflow 스크립트(`scripts/figma-sync.ts`, `prepare-figma-sync.ts`)도 이 패키지에 둔다. 스크립트가 쓰는 파일은 그대로 `packages/tokens/tokens/` 아래 세 파일뿐이다.
- 이 패키지는 release-please 대상이 아니다. pnpm은 `workspace:*` 의존을 풀 때 `version`이 필요하므로(tokens 빌드의 publint가 패키지를 pack한다) `version`은 `0.0.0`으로 둔다.
- Figma 기본 export fixture도 이 패키지에 있다. tokens와 플러그인의 테스트는 fixture를 파일 경로로 읽는다.
