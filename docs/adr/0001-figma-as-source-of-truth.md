# Figma를 디자인 언어의 원본으로 둔다

디자인 언어의 원본은 Figma로 둔다. 직접 만든 Figma 플러그인이 Variables를 DTCG JSON으로 내보내고 GitHub에 PR을 올리며, 코드는 PR 리뷰를 거쳐서만 바뀐다. 실무 조직은 디자이너가 Figma에서 원본을 관리하므로 같은 흐름을 연습하려는 것이다. Variables REST API는 Enterprise 전용이라 Professional 요금제에서는 플러그인이 유일한 내보내기 경로다.

처음에는 Variables(토큰)에 대해 정했고, 아이콘 파이프라인(Phase 0 스펙 8)에서 같은 원칙을 Icon으로 넓혔다. Figma 라이브러리 `Icons` 페이지의 Icon 컴포넌트(Figma)가 원본이고, 같은 플러그인의 아이콘 내보내기 명령이 SVG를 내보내 PR을 올린다.

## 검토한 대안

- **코드(git의 DTCG JSON)가 원본**: 개발자에게는 편하다. 하지만 디자이너가 원본을 관리하는 실무 구조와 반대 방향이다.
- **양방향 동기화**: 충돌 감지와 해결 비용이 학습 가치에 비해 너무 크다.

## 결과

- ~~역방향 Drift 검사(Figma와 코드가 어긋나면 CI에서 경고)를 따로 만든다.~~ 만들지 않는다(2026-12). [ADR-0006](./0006-figma-native-dtcg-as-token-source.md)으로 토큰 JSON이 곧 Figma 기본 export가 되어, 코드와 비교할 스냅샷이 따로 없다. 토큰 JSON을 손으로 고치는 것은 규칙(`AGENTS.md`, 아키텍처)으로 막는다. 아이콘 원본 SVG(`packages/icons/svg/`)도 Figma에서 내보낸 그대로이므로 같은 규칙으로 막는다. Figma만 바뀐 경우는 Professional에서 CI가 Figma 값을 읽을 수 없으므로 검사하지 않고, 내보낼 때 플러그인 미리보기의 diff와 `LIBRARY_PUBLISH` webhook 신호로 다룬다.
- `LIBRARY_PUBLISH` webhook은 데이터를 가져오는 수단이 아니라 "동기화가 필요하다"는 신호로만 쓴다.
- 플러그인은 PR을 직접 만들지 않고, PR을 여는 workflow를 실행시킨다([ADR-0007](./0007-plugin-dispatches-sync-workflow.md)).
