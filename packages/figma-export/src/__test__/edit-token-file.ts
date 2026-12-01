/**
 * 파일 묶음에서 파일 하나의 JSON을 고친 새 묶음을 돌려준다. 원래 묶음은 바꾸지 않는다.
 * `edit`은 파싱한 최상위 객체를 받아 그 자리에서 고친다. 묶음에 없는 파일이면 오타를 알리려고 오류를 던진다.
 * @example
 * editTokenFile({
 *   files: { "Primitive/default.tokens.json": '{"a":1}' },
 *   file: "Primitive/default.tokens.json",
 *   edit: (json) => { json.b = 2; },
 * })
 * // { "Primitive/default.tokens.json": '{"a":1,"b":2}' }
 */
export function editTokenFile({
  files,
  file,
  edit,
}: {
  files: Readonly<Record<string, string>>;
  file: string;
  edit: (json: Record<string, any>) => void;
}): Record<string, string> {
  const text = files[file];
  if (text === undefined) throw new Error(`묶음에 ${file}이 없다`);
  const json = JSON.parse(text);
  edit(json);
  return { ...files, [file]: JSON.stringify(json) };
}
