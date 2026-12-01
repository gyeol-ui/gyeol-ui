import type { UiMessage } from "../../@shared/messages.type.ts";

/** 플러그인 UI에서 main(Figma 샌드박스)으로 메시지를 보낸다. main의 origin은 정해져 있지 않아 `*`로 보낸다 */
export const postToMain = (message: UiMessage) =>
  parent.postMessage({ pluginMessage: message }, "*");
