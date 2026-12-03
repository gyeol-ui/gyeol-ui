// Figma 샌드박스에서 도는 진입점. 명령에 따라 Variables와 Style, 또는 Icons 페이지의 Icon을 읽어 UI로 보내고, PAT를 clientStorage에 둔다.
// 변환, 검증, GitHub 호출은 UI가 한다. UI는 하나이고, 어느 명령으로 실행됐는지 물어 그 명령의 화면을 그린다
import type {
  MainMessage,
  PluginCommand,
  UiMessage,
} from "./@shared/messages.type.ts";
import type { ExportedIcon } from "./@shared/exported-icon.type.ts";
import type { VariablesSnapshot } from "./@shared/variables-snapshot.type.ts";
import type { StylesSnapshot } from "./@shared/styles-snapshot.type.ts";

const command: PluginCommand =
  figma.command === "export-icons" ? "export-icons" : "export-tokens";

figma.showUI(__html__, {
  themeColors: true,
  width: 420,
  height: 520,
  title:
    command === "export-icons"
      ? "gyeol-ui 아이콘 내보내기"
      : "gyeol-ui 토큰 내보내기",
});

figma.ui.on("message", async (message: UiMessage) => {
  if (message.type === "read-command") {
    postToUi({ type: "command", command });
  } else if (message.type === "read-token-sources") {
    await postTokenSources();
  } else if (message.type === "read-icons") {
    await postIcons();
  } else if (message.type === "read-pat") {
    postToUi({ type: "pat", pat: await readPat() });
  } else if (message.type === "save-pat") {
    await figma.clientStorage.setAsync(PAT_KEY, message.pat);
    postToUi({ type: "pat", pat: message.pat });
  } else if (message.type === "clear-pat") {
    await figma.clientStorage.deleteAsync(PAT_KEY);
    postToUi({ type: "pat", pat: null });
  }
});

// 플러그인 UI iframe의 origin은 null이라 특정 origin을 지정할 수 없다
const postToUi = (message: MainMessage) =>
  figma.ui.postMessage(message, { origin: "*" });

/** Variables와 Style 스냅샷을 함께 읽어 UI로 보낸다. 읽지 못하면 이유를 보낸다 */
async function postTokenSources() {
  try {
    postToUi({
      type: "token-sources",
      snapshot: {
        ...(await readVariablesSnapshot()),
        ...(await readStylesSnapshot()),
      },
    });
  } catch (error) {
    postToUi({
      type: "read-failed",
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

/** Icons 페이지의 Icon을 내보내 UI로 보낸다. 읽지 못하면 이유를 보낸다 */
async function postIcons() {
  try {
    postToUi({ type: "icons", icons: await exportIcons() });
  } catch (error) {
    postToUi({
      type: "read-failed",
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * `Icons` 페이지 안의 컴포넌트를 모두 기본 옵션의 SVG 문자열로 내보낸다. 다른 페이지의 컴포넌트와 컴포넌트가 아닌 노드(출처 텍스트 등)는 무시한다.
 * 페이지 바로 아래가 아니라 section이나 frame 안에 둔 컴포넌트도 내보낸다. 이름 검사와 중복 검사는 UI가 한다
 */
async function exportIcons(): Promise<ExportedIcon[]> {
  const page = figma.root.children.find((p) => p.name === ICONS_PAGE);
  if (page === undefined) {
    throw new Error(`이 파일에 ${ICONS_PAGE} 페이지가 없다.`);
  }
  // documentAccess가 dynamic-page라 다른 페이지는 불러온 뒤에 읽을 수 있다
  await page.loadAsync();
  const components = page.findAllWithCriteria({ types: ["COMPONENT"] });
  return Promise.all(
    components.map(async (component) => ({
      name: component.name,
      svg: await component.exportAsync({ format: "SVG_STRING" }),
    })),
  );
}

const ICONS_PAGE = "Icons";

/** 저장된 PAT. 없거나 문자열이 아니면 `null`이다 */
async function readPat(): Promise<string | null> {
  const pat: unknown = await figma.clientStorage.getAsync(PAT_KEY);
  return typeof pat === "string" && pat !== "" ? pat : null;
}

/** clientStorage는 플러그인과 사용자 기기마다 따로라 이 키는 이 플러그인 안에서만 쓰인다 */
const PAT_KEY = "github-pat";

/** 이 파일의 로컬 collection과 variable을 직렬화할 수 있는 스냅샷으로 읽는다 */
async function readVariablesSnapshot(): Promise<VariablesSnapshot> {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const variables = await figma.variables.getLocalVariablesAsync();
  return {
    collections: collections.map((collection) => ({
      id: collection.id,
      key: collection.key,
      name: collection.name,
      defaultModeId: collection.defaultModeId,
      modes: collection.modes.map(({ name, modeId }) => ({ name, modeId })),
      variableIds: [...collection.variableIds],
    })),
    variables: variables.map((variable) => ({
      id: variable.id,
      key: variable.key,
      name: variable.name,
      variableCollectionId: variable.variableCollectionId,
      resolvedType: variable.resolvedType,
      scopes: [...variable.scopes],
      description: variable.description,
      hiddenFromPublishing: variable.hiddenFromPublishing,
      codeSyntax: { ...variable.codeSyntax },
      valuesByMode: { ...variable.valuesByMode },
    })),
  };
}

/**
 * 이 파일의 로컬 Text Style과 Effect Style을 직렬화할 수 있는 스냅샷으로 읽는다.
 * 필드 값은 바인딩한 변수에서 오므로, 바인딩과 검사할 값(문단 간격·들여쓰기, 효과 종류)만 담는다
 */
async function readStylesSnapshot(): Promise<StylesSnapshot> {
  const textStyles = await figma.getLocalTextStylesAsync();
  const effectStyles = await figma.getLocalEffectStylesAsync();
  return {
    textStyles: textStyles.map((style) => ({
      name: style.name,
      paragraphSpacing: style.paragraphSpacing,
      paragraphIndent: style.paragraphIndent,
      boundVariables: { ...style.boundVariables },
    })),
    effectStyles: effectStyles.map((style) => ({
      name: style.name,
      effects: style.effects.map((effect) => ({
        type: effect.type,
        // shader 효과에는 바인딩이 없다
        boundVariables:
          "boundVariables" in effect ? { ...effect.boundVariables } : {},
      })),
    })),
  };
}
