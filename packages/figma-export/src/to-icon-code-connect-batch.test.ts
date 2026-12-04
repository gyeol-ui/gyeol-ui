import { describe, expect, it } from "vitest";
import { IconValidationError, toIconCodeConnectBatch } from "./index.ts";
import { readFigmaComponentsFixture } from "../__test__/figma-components-fixture.ts";

const FILE_KEY = "dXV2PHLnvNOd0h2pJwh2Db";

describe(toIconCodeConnectBatch.name, () => {
  it("Icons 페이지의 컴포넌트마다 노드 URL, 이름, React 컴포넌트 이름, import 경로를 Icon 이름 순으로 돌려준다", async () => {
    // given
    const response = await readFigmaComponentsFixture();

    // when
    const batch = toIconCodeConnectBatch({ response, fileKey: FILE_KEY });

    // then
    expect(batch.templateFile).toBe("./icon.figma.batch.ts");
    expect(batch.components.map(({ name }) => name)).toEqual([
      "check",
      "chevron-down",
      "chevron-left",
      "chevron-right",
      "chevron-up",
      "circle-alert",
      "circle-check",
      "info",
      "loader-circle",
      "minus",
      "plus",
      "search",
      "x",
    ]);
    expect(
      batch.components.find(({ name }) => name === "chevron-down"),
    ).toEqual({
      url: "https://www.figma.com/design/dXV2PHLnvNOd0h2pJwh2Db?node-id=46-15",
      name: "chevron-down",
      component: "ChevronDownIcon",
      importPath: "@gyeol-ui/icons/chevron-down",
    });
  });

  it("Icons 페이지 밖의 컴포넌트(Button의 variant)는 뺀다", async () => {
    // given: fixture에는 Button 페이지의 variant 54개가 함께 있다
    const response = await readFigmaComponentsFixture();

    // when
    const batch = toIconCodeConnectBatch({ response, fileKey: FILE_KEY });

    // then
    expect(batch.components).toHaveLength(13);
    expect(
      batch.components.filter(({ url }) => url.endsWith("node-id=94-54")),
    ).toEqual([]);
  });

  it("Icons 페이지의 컴포넌트가 하나도 없으면 던진다. 빈 목록으로 publish해 기존 연결을 덮지 않게 하려는 것이다", () => {
    // given: Button 페이지의 컴포넌트만 있다
    const response = {
      meta: {
        components: [
          toPublishedComponent({ name: "variant=primary", pageName: "Button" }),
        ],
      },
    };

    // when, then
    expect(() =>
      toIconCodeConnectBatch({ response, fileKey: FILE_KEY }),
    ).toThrow("Figma 라이브러리의 Icons 페이지에 publish된 컴포넌트가 없다");
  });

  it("Icon 이름이 아이콘 이름 규칙을 어기면 위반을 모두 담은 IconValidationError를 던진다", () => {
    // given: ChevronDown은 kebab-case가 아니고, arrow-2와 arrow2는 둘 다 Arrow2Icon이 된다
    const response = {
      meta: {
        components: [
          toPublishedComponent({ nodeId: "1:1", name: "ChevronDown" }),
          toPublishedComponent({ nodeId: "1:2", name: "arrow-2" }),
          toPublishedComponent({ nodeId: "1:3", name: "arrow2" }),
          toPublishedComponent({ nodeId: "1:4", name: "check" }),
        ],
      },
    };

    // when
    let thrown: unknown;
    try {
      toIconCodeConnectBatch({ response, fileKey: FILE_KEY });
    } catch (error) {
      thrown = error;
    }

    // then
    expect(thrown).toBeInstanceOf(IconValidationError);
    if (!(thrown instanceof IconValidationError)) return;
    expect(thrown.violations.map(({ file, rule }) => ({ file, rule }))).toEqual(
      [
        { file: "ChevronDown.svg", rule: "icon-name" },
        { file: "arrow-2.svg", rule: "icon-name-unique" },
        { file: "arrow2.svg", rule: "icon-name-unique" },
      ],
    );
  });

  it.each([
    { case: "객체가 아니다", response: "Not found" },
    { case: "meta.components가 없다", response: { error: true, status: 404 } },
    {
      case: "meta.components가 배열이 아니다",
      response: { meta: { components: {} } },
    },
    {
      case: "컴포넌트에 node_id가 없다",
      response: {
        meta: {
          components: [
            { name: "plus", containing_frame: { pageName: "Icons" } },
          ],
        },
      },
    },
    {
      case: "컴포넌트에 containing_frame.pageName이 없다",
      response: {
        meta: { components: [{ node_id: "46:32", name: "plus" }] },
      },
    },
  ])("응답 모양이 잘못되면($case) 던진다", ({ response }) => {
    // when, then
    expect(() =>
      toIconCodeConnectBatch({ response, fileKey: FILE_KEY }),
    ).toThrow(
      "Figma REST GET /v1/files/:file_key/components 응답의 모양이 기대와 다르다",
    );
  });
});

/** REST 응답의 컴포넌트 하나. 검사에 쓰는 필드만 둔다 */
const toPublishedComponent = ({
  nodeId = "1:1",
  name,
  pageName = "Icons",
}: {
  nodeId?: string;
  name: string;
  pageName?: string;
}) => ({
  node_id: nodeId,
  name,
  containing_frame: { pageId: "1:0", pageName },
});
