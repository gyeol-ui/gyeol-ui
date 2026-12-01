import { useEffect, useState } from "react";
import type { MainMessage, PluginCommand } from "../@shared/messages.type.ts";
import { postToMain } from "./@shared/post-to-main.ts";
import { IconExport } from "./App.sub/IconExport.tsx";
import { TokenExport } from "./App.sub/TokenExport.tsx";

/** 플러그인 화면. main에 어느 명령으로 실행됐는지 묻고, 그 명령의 화면을 그린다. 답을 받기 전에는 아무것도 그리지 않는다 */
export function App() {
  const command = useCommand();
  if (command === undefined) return null;
  return command === "export-icons" ? <IconExport /> : <TokenExport />;
}

/** 플러그인을 실행한 명령. main이 답하기 전에는 `undefined`다 */
function useCommand(): PluginCommand | undefined {
  const [command, setCommand] = useState<PluginCommand>();
  useEffect(() => {
    const onMessage = (
      event: MessageEvent<{ pluginMessage?: MainMessage }>,
    ) => {
      const message = event.data.pluginMessage;
      if (message?.type === "command") setCommand(message.command);
    };
    window.addEventListener("message", onMessage);
    postToMain({ type: "read-command" });
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return command;
}
