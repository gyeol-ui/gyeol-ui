/** 그룹 안의 경로(`["color", "gray", "900"]`)에 값을 둔다. 중간 그룹이 없으면 만든다 */
export function setAtPath({
  group,
  path,
  value,
}: {
  group: Record<string, unknown>;
  path: readonly string[];
  value: unknown;
}): void {
  const [head, ...rest] = path;
  if (head === undefined) return;
  if (rest.length === 0) {
    group[head] = value;
    return;
  }
  const existing = group[head];
  const child: Record<string, unknown> = isGroup(existing) ? existing : {};
  group[head] = child;
  setAtPath({ group: child, path: rest, value });
}

const isGroup = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
