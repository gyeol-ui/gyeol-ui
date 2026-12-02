# Text Style과 Effect Style은 플러그인이 DTCG 복합 토큰으로 내보낸다

타이포그래피와 그림자는 Figma Text Style과 Effect Style로 만들고, 토큰 내보내기 플러그인이 이를 DTCG 표준 `typography`, `shadow` 복합 토큰으로 `Style/default.tokens.json`에 내보낸다. Style의 칸은 모두 변수에 바인딩해야 하고, 파일에는 그 변수를 가리키는 DTCG 참조(`{font.size.md}`)로 적는다. Figma 변수에는 복합 타입이 없고 기본 export는 Style을 내보내지 않는다(2026-12 확인). 그래도 디자이너가 실제로 적용하는 단위는 Style이다. 그래서 코드 클래스 `text-body-md`가 Text Style `body/md`와 같은 묶음을 가리키게 하려고, [ADR-0006](./0006-figma-native-dtcg-as-token-source.md)의 "토큰 원본은 기본 export와 같은 형식"을 Variables에만 적용하고 Style은 예외로 둔다.

## 검토한 대안

- **변수만 쓰고 묶음 이름을 경로에 넣기(`typography/body-md/size`)**: ADR-0006을 그대로 지키고 플러그인을 거의 고치지 않는다. 하지만 디자이너가 적용하는 Text Style과 변수 묶음이 어긋나도 잡지 못한다.
- **Style 조합을 코드에서 손으로 쓰기**: 출처가 Figma와 코드 두 곳이 되어 ADR-0001과 반대다.

## 결과

- `Style/default.tokens.json`은 플러그인으로만 바꿀 수 있다. 기본 export로 대신 동기화할 수 없고, 기본 export를 테스트 기준으로 쓸 수도 없다. 플러그인 테스트의 기대값은 Style과 변수 스냅샷으로 둔다.
- 토큰 파일이 네 개가 되고, 검증과 `figma-sync` workflow가 네 번째 파일을 받는다.
- Style 칸이 변수에 바인딩되지 않으면 내보내지 못한다. Figma에서 값을 직접 넣은 Style은 고쳐야 한다.
- Style 칸은 Primitive를 가리키고, 그림자 색만 Color Scheme을 따르도록 Semantic `shadow` Role을 가리킨다. 빌드는 Style을 `var()` 참조로 출력한다.
