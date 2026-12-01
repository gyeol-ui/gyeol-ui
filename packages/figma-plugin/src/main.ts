// Figma 샌드박스에서 도는 진입점. Variables를 읽어 UI로 보내고 PAT를 clientStorage에 둔다. 변환, 검증, GitHub 호출은 UI가 한다
import type { MainMessage, UiMessage } from "./@shared/messages.type.ts";
import type { VariablesSnapshot } from "./@shared/variables-snapshot.type.ts";

figma.showUI(__html__, { themeColors: true, width: 420, height: 520 });

figma.ui.on("message", async (message: UiMessage) => {
  if (message.type === "read-variables") {
    await postVariables();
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

/** Variables 스냅샷을 읽어 UI로 보낸다. 읽지 못하면 이유를 보낸다 */
async function postVariables() {
  try {
    postToUi({ type: "variables", snapshot: await readVariablesSnapshot() });
  } catch (error) {
    postToUi({
      type: "read-failed",
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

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
