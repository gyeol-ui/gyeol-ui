import { useEffect, useState } from "react";
import type { MainMessage } from "../../../../@shared/messages.type.ts";
import { postToMain } from "../../../@shared/post-to-main.ts";

/**
 * main의 clientStorage에 저장된 PAT. 읽는 중이면 `undefined`, 없으면 `null`이다.
 * PAT를 저장하거나 지우면 main이 보내는 새 값을 따른다. 두 명령 모두 이 PAT로 `main`을 읽고 동기화한다
 */
export function useStoredPat(): string | null | undefined {
  const [pat, setPat] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const onMessage = (
      event: MessageEvent<{ pluginMessage?: MainMessage }>,
    ) => {
      const message = event.data.pluginMessage;
      if (message?.type === "pat") setPat(message.pat);
    };
    window.addEventListener("message", onMessage);
    postToMain({ type: "read-pat" });
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return pat;
}
