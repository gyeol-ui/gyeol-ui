import { optimize, type XastElement, type XastRoot } from "svgo/browser";
import type { Violation } from "../@shared/violation.ts";

/** 문서 트리로 푼 SVG 파일 하나. `root`는 최상위 `<svg>` 요소다 */
export interface IconSvg {
  file: string;
  root: XastElement;
}

/**
 * SVG 문자열을 SVGO의 파서로 읽어 최상위 `<svg>` 요소를 돌려준다.
 * XML이 아니거나 최상위 요소가 `<svg>` 하나가 아니면 `icon-svg` 위반을 돌려준다.
 * SVGO가 파서를 따로 내보내지 않아서, 아무것도 바꾸지 않는 플러그인 하나로 문서 트리를 꺼낸다.
 */
export function parseIconSvg({
  file,
  svg,
}: {
  file: string;
  svg: string;
}): { ok: true; icon: IconSvg } | { ok: false; violation: Violation } {
  const toFailure = (detail: string) =>
    ({
      ok: false,
      violation: { file, path: "", rule: "icon-svg", detail },
    }) as const;
  let document: XastRoot | undefined;
  try {
    optimize(svg, {
      plugins: [
        {
          name: "capture-document",
          fn: (root) => {
            document = root;
          },
        },
      ],
    });
  } catch (error) {
    const reason = error instanceof Error ? `: ${error.message}` : "";
    return toFailure(`SVG를 읽지 못했다${reason}`);
  }
  const elements = (document?.children ?? []).filter(
    (child) => child.type === "element",
  );
  const [root] = elements;
  if (elements.length !== 1 || root?.name !== "svg") {
    return toFailure("최상위 요소는 svg 하나여야 한다");
  }
  return { ok: true, icon: { file, root } };
}
