import { isObject } from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/** `duration`은 Figma 기본 export가 내는 모양(`{ value, unit: "ms" }`)이고 값은 0 이상이다. 빌드가 `100ms`처럼 출력한다 */
export function checkDurationMs({ file, tokens }: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) =>
    token.type !== "duration" || isMsDuration(token.value)
      ? []
      : toViolation({
          file,
          token,
          rule: "duration-ms",
          detail: `duration은 0 이상의 ms 값({ value, unit: "ms" })이어야 한다. 지금은 ${JSON.stringify(token.value)}이다`,
        }),
  );
}

const isMsDuration = (value: unknown): boolean =>
  isObject(value) &&
  value.unit === "ms" &&
  typeof value.value === "number" &&
  value.value >= 0;
