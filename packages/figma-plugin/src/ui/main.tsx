// 플러그인 UI의 진입점. main에 어느 명령으로 실행됐는지 묻고, 그 명령의 화면을 그린다
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import type { MainMessage } from "../@shared/messages.type.ts";
import { IconExport } from "./IconExport.tsx";
import { postToMain } from "./@shared/post-to-main.ts";
import { TokenExport } from "./TokenExport.tsx";
import "./style.css";

const root = document.getElementById("root");
if (root === null) throw new Error("#root가 없다");

const onCommand = (event: MessageEvent<{ pluginMessage?: MainMessage }>) => {
  const message = event.data.pluginMessage;
  if (message?.type !== "command") return;
  window.removeEventListener("message", onCommand);
  createRoot(root).render(
    <StrictMode>
      {message.command === "export-icons" ? <IconExport /> : <TokenExport />}
    </StrictMode>,
  );
};
window.addEventListener("message", onCommand);
postToMain({ type: "read-command" });
