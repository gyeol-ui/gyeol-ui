/** 변수 이름(`/`로 잇는다)을 같은 collection 안의 DTCG 참조 문자열로 바꾼다 */
export const toTokenReference = (variableName: string): string =>
  `{${variableName.split("/").join(".")}}`;
