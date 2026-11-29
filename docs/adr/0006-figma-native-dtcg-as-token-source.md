# 토큰 원본은 Figma 기본 DTCG export와 같은 형식으로 둔다

토큰 원본 파일은 Figma의 기본 DTCG export가 내는 형식을 그대로 따른다. 파일 배치는 `tokens/<collection>/<mode>.tokens.json`이다. `com.figma.*` 확장, 32비트 float 오차, collection을 넘는 alias를 계산한 값과 `com.figma.aliasData`로 적는 방식, Composed Color를 `com.figma.composedColor`로 적는 방식까지 모두 그대로 둔다. 토큰 내보내기 플러그인(Figma ①)은 기본 export와 똑같은 파일을 만들고, tokens 빌드가 `com.figma.*`를 읽어 참조와 단위를 복원한다. 이 프로젝트만의 형식에 묶이지 않고 Figma 사용자라면 누구나 받는 형식을 다루는 법을 배우려는 것이다. 또 실제 기본 export를 테스트 기준(oracle)으로 써서 "플러그인 출력 = 기본 export"를 검사할 수 있다.

## 검토한 대안

- **우리 형식(`primitive.json`, `semantic/light.json`, `$extensions.gyeol.alias`)**: Semantic이 Primitive를 DTCG 표준 참조(`{color.gray.900}`)로 가리켜서 Style Dictionary가 바로 읽는다. 하지만 프로젝트 고유 형식이라 다른 도구나 Figma 기본 import/export와 맞지 않는다.
- **기본 export와 비슷하게 만들되 collection을 넘는 alias만 표준 참조로 바꾸기**: Figma 형식도 DTCG 표준도 아닌 세 번째 형식이 되고, 기본 export를 테스트 기준으로 쓸 수 없다.

## 결과

- 기본 export는 collection을 넘는 alias의 `$value`에 계산한 색을 넣고 참조는 `com.figma.aliasData`에만 남긴다. tokens 빌드에는 `com.figma.*`를 읽어 참조로 바꾸는 전처리가 꼭 필요하다.
- FLOAT는 단위 없는 `number`로 나온다. px는 빌드가 경로의 범주(`spacing`, `radius`)를 보고 붙인다.
- 원본에 `com.figma.variableId` 같은 Figma 내부 id가 들어간다. 변수를 지우고 다시 만들면 값이 같아도 diff가 생긴다.
- Figma가 export 형식을 바꾸면 빌드와 플러그인을 함께 고쳐야 한다. 기본 export fixture를 다시 떠서 확인한다.
- 파일 안에는 collection 이름이 없다. collection은 디렉터리 이름으로만 알 수 있다.
