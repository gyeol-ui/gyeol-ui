/**
 * DTCG 그룹 안의 토큰 경로에 토큰을 넣는다. 경로 중간의 그룹이 없으면 만들고, 있으면 그 안에 더한다.
 * `/`로 이은 Figma 변수 이름이나 Style 이름을 나눈 평평한 경로를 토큰 파일의 중첩된 그룹 모양으로 바꾼다.
 * @example
 * const group = { color: { white: {…} } };
 * addTokenToGroup({ group, path: ["color", "gray", "900"], token: { $type: "color", … } });
 * // group: { color: { white: {…}, gray: { "900": { $type: "color", … } } } }
 */
export function addTokenToGroup({
  group,
  path,
  token,
}: {
  group: Record<string, unknown>;
  /** 토큰 경로를 조각으로 나눈 것. 예: `["color", "gray", "900"]` */
  path: readonly string[];
  token: unknown;
}): void {
  const [head, ...rest] = path;
  if (head === undefined) return;
  if (rest.length === 0) {
    group[head] = token;
    return;
  }
  const existing = group[head];
  const child: Record<string, unknown> = isGroup(existing) ? existing : {};
  group[head] = child;
  addTokenToGroup({ group: child, path: rest, token });
}

const isGroup = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
