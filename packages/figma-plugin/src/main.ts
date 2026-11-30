// Figma 샌드박스에서 도는 진입점. Variables를 읽어 UI로 보내기만 하고, 변환과 검증은 UI가 한다
import type { MainMessage, UiMessage } from "./messages.ts";
import type { VariablesSnapshot } from "./variables-snapshot.ts";

figma.showUI(__html__, { themeColors: true, width: 420, height: 520 });

figma.ui.on("message", async (message: UiMessage) => {
  if (message.type !== "read-variables") return;
  try {
    postToUi({ type: "variables", snapshot: await readVariablesSnapshot() });
  } catch (error) {
    postToUi({
      type: "read-failed",
      message: error instanceof Error ? error.message : String(error),
    });
  }
});

// 플러그인 UI iframe의 origin은 null이라 특정 origin을 지정할 수 없다
const postToUi = (message: MainMessage) =>
  figma.ui.postMessage(message, { origin: "*" });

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
