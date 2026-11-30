import { describe, expect, it } from "vitest";
import { editTokenFile } from "./edit-token-file.ts";

describe(editTokenFile.name, () => {
  it("파일 하나의 JSON을 고친 새 묶음을 돌려주고 원래 묶음은 그대로 둔다", () => {
    // given
    const files = { "a.json": '{"x":1}', "b.json": '{"y":2}' };

    // when
    const edited = editTokenFile({
      files,
      file: "a.json",
      edit: (json) => {
        json.z = 3;
      },
    });

    // then
    expect(edited).toEqual({ "a.json": '{"x":1,"z":3}', "b.json": '{"y":2}' });
    expect(files).toEqual({ "a.json": '{"x":1}', "b.json": '{"y":2}' });
  });

  it("묶음에 없는 파일이면 오류를 던진다", () => {
    // given
    const files = { "a.json": "{}" };

    // when
    const edit = () => editTokenFile({ files, file: "b.json", edit: () => {} });

    // then
    expect(edit).toThrow("묶음에 b.json이 없다");
  });
});
