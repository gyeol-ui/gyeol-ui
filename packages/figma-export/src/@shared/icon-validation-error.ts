import { ValidationError, type IconViolation } from "./violation.ts";

/**
 * 아이콘 이름이나 SVG가 규칙을 어겼을 때 던지는 오류. 위반을 모두 담는다.
 * SVGO를 불러오지 않는 파일에 둔다. 의존성을 설치하지 않고 도는 figma-code-connect workflow가 Icon batch를 만들 때도 쓰기 때문이다.
 */
export class IconValidationError extends ValidationError<IconViolation> {
  constructor(violations: readonly IconViolation[]) {
    super({ subject: "아이콘 SVG가", violations });
    this.name = "IconValidationError";
  }
}
