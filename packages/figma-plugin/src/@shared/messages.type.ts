import type { VariablesSnapshot } from "./variables-snapshot.type.ts";

/**
 * UI → main 메시지.
 * PAT는 main만 쓸 수 있는 `figma.clientStorage`에 두므로 읽기, 저장, 지우기를 main에 맡긴다. 확인(GitHub 호출)은 UI가 먼저 한다
 */
export type UiMessage =
  | { type: "read-variables" }
  | { type: "read-pat" }
  | { type: "save-pat"; pat: string }
  | { type: "clear-pat" };

/** main → UI 메시지. `pat`은 PAT를 읽거나, 저장하거나, 지운 뒤의 저장된 값이다. 없으면 `null`이다 */
export type MainMessage =
  | { type: "variables"; snapshot: VariablesSnapshot }
  | { type: "read-failed"; message: string }
  | { type: "pat"; pat: string | null };
