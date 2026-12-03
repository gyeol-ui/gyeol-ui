import {
  findShadowLayers,
  isObject,
  isReference,
  SHADOW_FIELDS,
  TYPOGRAPHY_FIELDS,
  type Token,
} from "../read-figma-export.ts";
import {
  type TokenFile,
  toViolation,
  type TokenViolation,
} from "../@shared/violation.ts";

/**
 * Style마다 정해진 필드가 빠짐없이 있고 그 밖의 필드는 없는지, 모든 필드 값이 숫자가 아니라 변수 참조(`"fontSize": "{font.size.md}"`)인지 검사한다.
 * - Text Style: {@link TYPOGRAPHY_FIELDS} 다섯 필드
 * - Effect Style: 겹마다 {@link SHADOW_FIELDS} 다섯 필드. `inset`은 참조가 아니라 켜고 끄는 값이라 이 규칙의 필드가 아니다
 *
 * 숫자를 직접 적으면 Primitive를 바꿔도 그 Style만 따라 바뀌지 않는다.
 */
export function checkStyleReference({
  file,
  tokens,
}: TokenFile): TokenViolation[] {
  return tokens.flatMap((token) => {
    const target = findStyleFieldSpec(token);
    if (target === undefined) return [];
    const { label, fields, layers, skipped } = target;
    const notReferences = fields.filter((field) =>
      layers.some((layer) => !isReference(layer[field])),
    );
    const extras = [
      ...new Set(layers.flatMap((layer) => Object.keys(layer))),
    ].filter(
      (key) =>
        !fields.some((field) => field === key) &&
        !skipped.some((field) => field === key),
    );
    const problems = [
      ...(notReferences.length > 0
        ? [`변수 참조가 아닌 필드: ${notReferences.join(", ")}`]
        : []),
      ...(extras.length > 0 ? [`쓰지 않는 필드: ${extras.join(", ")}`] : []),
    ];
    return problems.length === 0
      ? []
      : toViolation({
          file,
          token,
          rule: "style-reference",
          detail: `${label} ${fields.join(", ")} 필드를 모두 변수 참조로 둔다. ${problems.join(". ")}`,
        });
  });
}

/** Style 타입마다 검사할 필드와, 필드를 담은 객체 목록(Effect Style은 겹마다 하나). Style이 아니거나 모양이 틀리면 undefined다 */
function findStyleFieldSpec(token: Token):
  | {
      label: string;
      fields: readonly string[];
      layers: Record<string, unknown>[];
      skipped: readonly string[];
    }
  | undefined {
  if (token.type === "typography" && isObject(token.value)) {
    return {
      label: "Text Style은",
      fields: TYPOGRAPHY_FIELDS,
      layers: [token.value],
      skipped: [],
    };
  }
  const layers = findShadowLayers(token);
  return layers === undefined
    ? undefined
    : {
        label: "Effect Style은 겹마다",
        fields: SHADOW_FIELDS,
        layers,
        skipped: ["inset"],
      };
}
