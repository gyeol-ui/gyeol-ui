import { describe, expect, it } from "vitest";
import {
  toDispatchFailureReason,
  toPatCheckFailureReason,
  toRunUrl,
} from "./github-sync.helper.ts";

describe(toPatCheckFailureReason.name, () => {
  it("401이면 PAT를 다시 입력하라고 안내한다", () => {
    // given, when
    const reason = toPatCheckFailureReason({
      status: 401,
      body: { message: "Bad credentials" },
    });

    // then
    expect(reason).toBe(
      "PAT가 틀렸거나 만료됐다. 새 PAT를 다시 입력한다(GitHub: Bad credentials).",
    );
  });

  it("404면 PAT의 저장소 접근과 권한을 확인하라고 안내한다", () => {
    // given, when
    const reason = toPatCheckFailureReason({
      status: 404,
      body: { message: "Not Found" },
    });

    // then
    expect(reason).toBe(
      "PAT로 gyeol-ui/gyeol-ui의 figma-sync workflow를 찾지 못했다. PAT의 저장소 접근에 gyeol-ui/gyeol-ui가 있고 Actions 권한이 있는지 확인한다(GitHub: Not Found).",
    );
  });

  it("그 밖의 실패는 상태 코드와 GitHub의 메시지를 알려 준다", () => {
    // given, when
    const reason = toPatCheckFailureReason({
      status: 403,
      body: { message: "Resource not accessible by personal access token" },
    });

    // then
    expect(reason).toBe(
      "PAT를 확인하다 HTTP 403 응답을 받았다(GitHub: Resource not accessible by personal access token).",
    );
  });

  it("응답에 메시지가 없으면 상태 코드만 알려 준다", () => {
    // given, when
    const reason = toPatCheckFailureReason({ status: 500, body: undefined });

    // then
    expect(reason).toBe("PAT를 확인하다 HTTP 500 응답을 받았다.");
  });
});

describe(toDispatchFailureReason.name, () => {
  it("401이면 PAT를 지우고 다시 입력하라고 안내한다", () => {
    // given, when
    const reason = toDispatchFailureReason({
      status: 401,
      body: { message: "Bad credentials" },
    });

    // then
    expect(reason).toBe(
      "PAT가 틀렸거나 만료됐다. PAT를 지우고 새 PAT를 입력한다(GitHub: Bad credentials).",
    );
  });

  it("그 밖의 실패는 상태 코드와 GitHub의 메시지를 알려 준다", () => {
    // given, when
    const reason = toDispatchFailureReason({
      status: 422,
      body: {
        message: 'Unexpected inputs provided: ["extra"]',
        documentation_url: "https://docs.github.com/rest",
      },
    });

    // then
    expect(reason).toBe(
      'GitHub가 workflow 실행을 거절했다(HTTP 422). GitHub: Unexpected inputs provided: ["extra"]',
    );
  });

  it("응답에 메시지가 없으면 상태 코드만 알려 준다", () => {
    // given, when
    const reason = toDispatchFailureReason({ status: 502, body: "<html>" });

    // then
    expect(reason).toBe("GitHub가 workflow 실행을 거절했다(HTTP 502).");
  });
});

describe(toRunUrl.name, () => {
  it("dispatch 응답의 html_url이 workflow 실행 링크다", () => {
    // given, when
    const url = toRunUrl({
      body: {
        workflow_run_id: 1,
        run_url:
          "https://api.github.com/repos/gyeol-ui/gyeol-ui/actions/runs/1",
        html_url: "https://github.com/gyeol-ui/gyeol-ui/actions/runs/1",
      },
      workflowFile: "figma-sync-icons.yml",
    });

    // then
    expect(url).toBe("https://github.com/gyeol-ui/gyeol-ui/actions/runs/1");
  });

  it("응답에 html_url이 없으면 그 workflow의 실행 목록으로 간다", () => {
    // given, when
    const url = toRunUrl({
      body: undefined,
      workflowFile: "figma-sync-icons.yml",
    });

    // then
    expect(url).toBe(
      "https://github.com/gyeol-ui/gyeol-ui/actions/workflows/figma-sync-icons.yml",
    );
  });
});
