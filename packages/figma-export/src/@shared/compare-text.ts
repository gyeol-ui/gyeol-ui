/** locale에 상관없이 UTF-16 코드 순서로 비교한다. 플러그인과 Node에서 순서가 같게 하려는 것이다 */
export const compareText = ({ a, b }: { a: string; b: string }): number =>
  a < b ? -1 : a > b ? 1 : 0;
