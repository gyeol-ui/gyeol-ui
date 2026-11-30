import type { VariablesSnapshot } from "./variables-snapshot.ts";

/** UI → main 메시지 */
export type UiMessage = { type: "read-variables" };

/** main → UI 메시지 */
export type MainMessage =
  | { type: "variables"; snapshot: VariablesSnapshot }
  | { type: "read-failed"; message: string };
