import {
  checkIconNameUnique,
  toIconComponentName,
} from "./parse-figma-icons.helper/check-icon-name-unique.ts";
import { checkIconName } from "./parse-figma-icons.helper/check-icon-name.ts";
import { IconValidationError } from "./@shared/icon-validation-error.ts";
import { isObject } from "./read-figma-export.ts";

/** Code Connect batch JSON(`*.figma.batch.json`)의 Icon 하나. `url` 말고는 Icon batch template이 `figma.batch`로 읽는다 */
export interface IconCodeConnectEntry {
  /** Icon 컴포넌트(Figma)의 노드 URL. 예: `https://www.figma.com/design/<file key>?node-id=46-15` */
  url: string;
  /** Icon 이름(Figma 컴포넌트 이름). 예: `chevron-down` */
  name: string;
  /** Icon 컴포넌트(React)의 이름. Code Connect의 컴포넌트 이름으로도 쓰인다. 예: `ChevronDownIcon` */
  component: string;
  /** Icon 하나의 subpath. 예: `@gyeol-ui/icons/chevron-down` */
  importPath: string;
}

/** Icon batch JSON 전체. `templateFile`은 batch JSON 기준 상대 경로다 */
export interface IconCodeConnectBatch {
  templateFile: string;
  components: IconCodeConnectEntry[];
}

/**
 * Figma REST `GET /v1/files/:file_key/components` 응답에서 `Icons` 페이지의 컴포넌트만 골라 Icon batch JSON을 만든다.
 * 결과는 Icon 이름 순이다. 아이콘 원본 SVG와 같은 이름 규칙(kebab-case, React 컴포넌트 이름이 겹치지 않음)을 검사한다.
 *
 * 다음이면 던진다. 빈 목록이나 잘못된 목록으로 publish해 기존 연결을 덮지 않게 하려는 것이다.
 * - 응답 모양이 기대와 다르다: `Error`
 * - `Icons` 페이지의 컴포넌트가 하나도 없다: `Error`
 * - Icon 이름이 이름 규칙을 어겼다: 위반을 모두 담은 `IconValidationError`. 위반의 `file`은 `<Icon 이름>.svg`다
 */
export function toIconCodeConnectBatch({
  response,
  fileKey,
}: {
  /** REST 응답 JSON 그대로 */
  response: unknown;
  /** 라이브러리 파일의 file key. 노드 URL에 쓴다 */
  fileKey: string;
}): IconCodeConnectBatch {
  const icons = readComponents(response)
    .filter(({ containing_frame }) => containing_frame.pageName === ICONS_PAGE)
    .toSorted((a, b) => compareText({ a: a.name, b: b.name }));
  if (icons.length === 0) {
    throw new Error(
      `Figma 라이브러리의 ${ICONS_PAGE} 페이지에 publish된 컴포넌트가 없다`,
    );
  }
  // Figma 컴포넌트 이름이 곧 아이콘 원본 SVG의 파일 이름이므로, 아이콘 이름 규칙을 그 파일 이름으로 검사한다
  const files = icons.map(({ name }) => `${name}.svg`);
  const nameViolations = files.flatMap((file) => checkIconName(file));
  const violations = [
    ...nameViolations,
    ...checkIconNameUnique(
      files.filter((file) => !nameViolations.some((v) => v.file === file)),
    ),
  ].toSorted((a, b) => compareText({ a: a.file, b: b.file }));
  if (violations.length > 0) throw new IconValidationError(violations);
  return {
    templateFile: ICON_BATCH_TEMPLATE,
    components: icons.map(({ node_id, name }) => ({
      url: `https://www.figma.com/design/${fileKey}?node-id=${node_id.replace(":", "-")}`,
      name,
      component: toIconComponentName(`${name}.svg`),
      importPath: `@gyeol-ui/icons/${name}`,
    })),
  };
}

/** REST 응답의 컴포넌트 하나에서 쓰는 필드 */
interface PublishedComponent {
  /** 예: `46:15` */
  node_id: string;
  name: string;
  containing_frame: { pageName: string };
}

/** REST 응답에서 컴포넌트 목록을 꺼낸다. 쓰는 필드의 모양이 다르면 던진다 */
function readComponents(response: unknown): PublishedComponent[] {
  const components =
    isObject(response) && isObject(response.meta)
      ? response.meta.components
      : undefined;
  if (!Array.isArray(components) || !components.every(isPublishedComponent)) {
    throw new Error(
      "Figma REST GET /v1/files/:file_key/components 응답의 모양이 기대와 다르다. meta.components의 항목마다 node_id, name, containing_frame.pageName(문자열)이 있어야 한다",
    );
  }
  return components;
}

const isPublishedComponent = (value: unknown): value is PublishedComponent =>
  isObject(value) &&
  typeof value.node_id === "string" &&
  typeof value.name === "string" &&
  isObject(value.containing_frame) &&
  typeof value.containing_frame.pageName === "string";

const ICONS_PAGE = "Icons";

/** Icon batch template의 batch JSON 기준 경로. 둘 다 `packages/icons/src/`에 있다 */
const ICON_BATCH_TEMPLATE = "./icon.figma.batch.ts";

/** locale에 상관없이 UTF-16 코드 순서로 비교한다. 플러그인과 Node에서 순서가 같게 하려는 것이다 */
const compareText = ({ a, b }: { a: string; b: string }): number =>
  a < b ? -1 : a > b ? 1 : 0;
