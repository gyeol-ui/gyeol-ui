import { readFile } from "node:fs/promises";

/**
 * Figma REST `GET /v1/files/:file_key/components` 응답 fixture(fixtures/figma-components.json)를 JSON으로 읽는다.
 * 만든 방법은 이 패키지 README의 "개발"에 있다.
 * @example
 * await readFigmaComponentsFixture()
 * // { error: false, status: 200, meta: { components: [{ node_id: "46:5", name: "check", containing_frame: { pageName: "Icons", … }, … }, …] } }
 */
export async function readFigmaComponentsFixture(): Promise<unknown> {
  return JSON.parse(await readFile(FIXTURE, "utf8")) as unknown;
}

const FIXTURE = new URL("../fixtures/figma-components.json", import.meta.url);
