import type { ExportedIcon } from "./exported-icon.type.ts";
import type { TokenSourceSnapshot } from "./styles-snapshot.type.ts";

/** manifest `menu`의 명령 id. 명령마다 다른 화면을 띄운다 */
export type PluginCommand = "export-tokens" | "export-icons";

/**
 * UI → main 메시지.
 * UI는 먼저 `read-command`로 어느 명령으로 실행됐는지 묻고 그 명령의 화면을 그린다.
 * PAT는 main만 쓸 수 있는 `figma.clientStorage`에 두므로 읽기, 저장, 지우기를 main에 맡긴다. 확인(GitHub 호출)은 UI가 먼저 한다
 */
export type UiMessage =
  | { type: "read-command" }
  | { type: "read-token-sources" }
  | { type: "read-icons" }
  | { type: "read-pat" }
  | { type: "save-pat"; pat: string }
  | { type: "clear-pat" };

/** main → UI 메시지. `pat`은 PAT를 읽거나, 저장하거나, 지운 뒤의 저장된 값이다. 없으면 `null`이다 */
export type MainMessage =
  | { type: "command"; command: PluginCommand }
  | { type: "token-sources"; snapshot: TokenSourceSnapshot }
  | { type: "icons"; icons: ExportedIcon[] }
  | { type: "read-failed"; message: string }
  | { type: "pat"; pat: string | null };
