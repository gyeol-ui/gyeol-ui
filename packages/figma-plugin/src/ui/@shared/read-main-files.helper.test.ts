import { describe, expect, it } from "vitest";
import {
  toDirectoryFileNames,
  toMainReadFailureReason,
} from "./read-main-files.helper.ts";

describe(toMainReadFailureReason.name, () => {
  it("요청 한도를 다 썼으면 한도가 풀릴 때까지 남은 시간을 분 단위로 올려 알려 준다", () => {
    // given, when
    const reason = toMainReadFailureReason({
      repoPath: "packages/tokens/tokens/Primitive/default.tokens.json",
      status: 403,
      headers: new Headers({
        "x-ratelimit-remaining": "0",
        "x-ratelimit-reset": "1800000600",
      }),
      now: new Date(1800000000_000 + 1000),
    });

    // then
    expect(reason).toBe(
      "GitHub API 요청 한도를 다 썼다. 10분 뒤에 다시 읽는다.",
    );
  });

  it("2차 요청 한도에 걸리면 retry-after의 초를 분 단위로 올려 알려 준다", () => {
    // given, when
    const reason = toMainReadFailureReason({
      repoPath: "packages/tokens/tokens/Primitive/default.tokens.json",
      status: 429,
      headers: new Headers({ "retry-after": "90" }),
      now: new Date(1800000000_000),
    });

    // then
    expect(reason).toBe(
      "GitHub API 요청 한도를 다 썼다. 2분 뒤에 다시 읽는다.",
    );
  });

  it("404면 main에 그 파일이 없다고 알려 준다", () => {
    // given, when
    const reason = toMainReadFailureReason({
      repoPath: "packages/tokens/tokens/Semantic/dark.tokens.json",
      status: 404,
      headers: new Headers(),
      now: new Date(1800000000_000),
    });

    // then
    expect(reason).toBe(
      "main에서 packages/tokens/tokens/Semantic/dark.tokens.json을 찾지 못했다.",
    );
  });

  it("401이면 PAT를 바꾸라고 안내한다", () => {
    // given, when
    const reason = toMainReadFailureReason({
      repoPath: "packages/icons/svg",
      status: 401,
      headers: new Headers(),
      now: new Date(1800000000_000),
    });

    // then
    expect(reason).toBe(
      "PAT가 틀렸거나 만료돼 main을 읽지 못했다. PAT를 지우고 새 PAT를 입력한다.",
    );
  });

  it("남은 한도가 있는 403이면 PAT에 저장소 내용을 읽을 권한이 없다고 안내한다", () => {
    // given, when
    const reason = toMainReadFailureReason({
      repoPath: "packages/tokens/tokens/Semantic/light.tokens.json",
      status: 403,
      headers: new Headers({ "x-ratelimit-remaining": "42" }),
      now: new Date(1800000000_000),
    });

    // then
    expect(reason).toBe(
      "PAT로 packages/tokens/tokens/Semantic/light.tokens.json을 읽을 권한이 없다. 비공개 저장소면 PAT에 Contents 읽기 권한을 준다.",
    );
  });

  it("그 밖의 상태면 상태 코드를 알려 준다", () => {
    // given, when
    const reason = toMainReadFailureReason({
      repoPath: "packages/tokens/tokens/Semantic/light.tokens.json",
      status: 502,
      headers: new Headers(),
      now: new Date(1800000000_000),
    });

    // then
    expect(reason).toBe(
      "GitHub에 packages/tokens/tokens/Semantic/light.tokens.json을 요청해 HTTP 502 응답을 받았다.",
    );
  });

  it("요청 한도에 걸렸는데 남은 시간을 알 수 없으면 시간 없이 알려 준다", () => {
    // given, when
    const reason = toMainReadFailureReason({
      repoPath: "packages/tokens/tokens/Primitive/default.tokens.json",
      status: 429,
      headers: new Headers({ "retry-after": "Wed, 21 Oct 2026 07:28:00 GMT" }),
      now: new Date(1800000000_000),
    });

    // then
    expect(reason).toBe(
      "GitHub API 요청 한도를 다 썼다. 잠시 뒤에 다시 읽는다.",
    );
  });
});

describe(toDirectoryFileNames.name, () => {
  it("디렉터리 목록 응답에서 파일의 이름만 꺼낸다", () => {
    // given, when
    const names = toDirectoryFileNames([
      { name: ".gitkeep", path: "packages/icons/svg/.gitkeep", type: "file" },
      { name: "check.svg", path: "packages/icons/svg/check.svg", type: "file" },
      { name: "nested", path: "packages/icons/svg/nested", type: "dir" },
      { name: "x.svg", path: "packages/icons/svg/x.svg", type: "file" },
    ]);

    // then
    expect(names).toEqual([".gitkeep", "check.svg", "x.svg"]);
  });

  it("디렉터리 목록이 아니면(파일 하나의 응답 등) undefined다", () => {
    // given, when
    const names = toDirectoryFileNames({
      name: "svg",
      path: "packages/icons/svg",
      type: "file",
    });

    // then
    expect(names).toBeUndefined();
  });
});
