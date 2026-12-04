import { ValidationError, type IconViolation } from "./violation.ts";

/**
 * 아이콘 이름이나 SVG가 규칙을 어겼을 때 던지는 오류. 위반을 모두 담는다.
 * 의존성 없이 import할 수 있도록 SVGO를 불러오는 파일(parse-figma-icons.ts)과 따로 둔다.
 */
export class IconValidationError extends ValidationError<IconViolation> {
  constructor(violations: readonly IconViolation[]) {
    super({ subject: "아이콘 SVG가", violations });
    this.name = "IconValidationError";
  }
}
