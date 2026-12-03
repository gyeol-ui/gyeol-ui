import {
  SHADOW_FIELDS,
  TYPOGRAPHY_FIELDS,
  type ShadowField,
} from "@gyeol-ui/figma-export";
import type {
  SnapshotEffect,
  SnapshotEffectStyle,
  SnapshotTextStyle,
  StylesSnapshot,
} from "../../../@shared/styles-snapshot.type.ts";
import type { SnapshotVariable } from "../../../@shared/variables-snapshot.type.ts";
import { addTokenToGroup } from "./@shared/add-token-to-group.ts";
import { toTokenReference } from "./@shared/to-token-reference.ts";

/**
 * 로컬 Text Style과 Effect Style을 Style 파일(JSON 텍스트)로 바꾼다(ADR-0012).
 * - 경로는 범주(`typography`, `shadow`) 뒤에 Figma의 Style 이름을 `/`에서 나눠 붙인다. 예: `body/md` → `typography.body.md`
 * - 필드 값은 바인딩한 변수 이름을 DTCG 참조로 적는다. 예: `{font.size.md}`. 그림자 한 겹이면 객체, 여러 겹이면 배열이다
 * - 바인딩하지 않은 필드, `fontStyle` 바인딩, 0이 아닌 문단 간격·들여쓰기, drop shadow가 아닌 효과가 있으면 문제를 모두 담은 {@link UnsupportedStylesError}를 던진다
 *
 * 다른 토큰 파일처럼 들여쓰기 2칸이고 끝에 줄바꿈이 없다.
 */
export function toStyleFile({
  textStyles,
  effectStyles,
  variables,
}: StylesSnapshot & {
  variables: readonly Pick<SnapshotVariable, "id" | "name">[];
}): string {
  const names = new Map(variables.map(({ id, name }) => [id, name]));
  const results = [
    ...textStyles.map((style) => toTypographyToken({ style, names })),
    ...effectStyles.map((style) => toShadowToken({ style, names })),
  ];
  const problems = results.flatMap((result) =>
    result.ok ? [] : result.problems,
  );
  if (problems.length > 0) throw new UnsupportedStylesError(problems);

  const group: Record<string, unknown> = {};
  for (const result of results) {
    if (result.ok)
      addTokenToGroup({ group, path: result.path, token: result.token });
  }
  return JSON.stringify(group, null, 2);
}

/** 내보낼 수 없는 Style이 있을 때 던지는 오류. 문제마다 Style 이름과 필드 이름을 담는다 */
export class UnsupportedStylesError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(
      [
        `내보낼 수 없는 Style이 ${problems.length}곳 있다.`,
        ...problems.map((problem) => `  ${problem}`),
      ].join("\n"),
    );
    this.name = "UnsupportedStylesError";
    this.problems = problems;
  }
}

/** Style 하나를 바꾼 결과. 내보낼 수 없으면 문제를 모두 담는다 */
type StyleTokenResult =
  | { ok: true; path: string[]; token: Record<string, unknown> }
  | { ok: false; problems: string[] };

type VariableNames = ReadonlyMap<string, string>;

function toTypographyToken({
  style,
  names,
}: {
  style: SnapshotTextStyle;
  names: VariableNames;
}): StyleTokenResult {
  const label = `Text Style ${style.name}`;
  const problems: string[] = [];
  if (style.boundVariables.fontStyle !== undefined) {
    problems.push(
      `${label}: fontStyle 필드가 바인딩되어 있다. fontWeight 숫자 변수로 바인딩하세요`,
    );
  }
  for (const field of ["paragraphSpacing", "paragraphIndent"] as const) {
    if (style[field] !== 0) {
      problems.push(
        `${label}: ${field} 값이 0이 아니다(${style[field]}). 0으로 둔다`,
      );
    }
  }
  const value: Record<string, string> = {};
  for (const field of TYPOGRAPHY_FIELDS) {
    const reference = toFieldReference({
      alias: style.boundVariables[field],
      names,
      label: `${label}: ${field}`,
    });
    if (reference.ok) value[field] = reference.value;
    else problems.push(reference.problem);
  }
  if (problems.length > 0) return { ok: false, problems };
  return {
    ok: true,
    path: ["typography", ...style.name.split("/")],
    token: { $type: "typography", $value: value },
  };
}

function toShadowToken({
  style,
  names,
}: {
  style: SnapshotEffectStyle;
  names: VariableNames;
}): StyleTokenResult {
  const label = `Effect Style ${style.name}`;
  const results = style.effects.map((effect, i) => {
    const effectLabel = `${label}: 효과 ${i + 1}`;
    if (effect.type !== "DROP_SHADOW") {
      return {
        layer: {},
        problems: [
          `${effectLabel}의 type이 ${effect.type}다. DROP_SHADOW만 쓴다`,
        ],
      };
    }
    return toShadowLayer({ effect, names, label: effectLabel });
  });
  const problems = results.flatMap((result) => result.problems);
  const layers = results.map(({ layer }) => layer);
  if (problems.length > 0) return { ok: false, problems };
  return {
    ok: true,
    path: ["shadow", ...style.name.split("/")],
    token: {
      $type: "shadow",
      $value: layers.length === 1 ? layers[0] : layers,
    },
  };
}

/** drop shadow 한 겹을 DTCG `shadow` 한 겹으로 바꾼다. 바인딩 문제가 있으면 함께 돌려준다 */
function toShadowLayer({
  effect,
  names,
  label,
}: {
  effect: SnapshotEffect;
  names: VariableNames;
  label: string;
}): { layer: Record<string, string>; problems: string[] } {
  const layer: Record<string, string> = {};
  const problems: string[] = [];
  for (const field of SHADOW_FIELDS) {
    const figmaField = FIGMA_SHADOW_FIELDS[field];
    const reference = toFieldReference({
      alias: effect.boundVariables[figmaField],
      names,
      label: `${label}의 ${figmaField}`,
    });
    if (reference.ok) layer[field] = reference.value;
    else problems.push(reference.problem);
  }
  return { layer, problems };
}

/** DTCG `shadow` 필드 → 바인딩하는 Figma 효과 필드. 이름이 다른 것은 `blur`(Figma `radius`)뿐이다 */
const FIGMA_SHADOW_FIELDS: Record<ShadowField, VariableBindableEffectField> = {
  color: "color",
  offsetX: "offsetX",
  offsetY: "offsetY",
  blur: "radius",
  spread: "spread",
};

/** 필드에 바인딩한 변수를 DTCG 참조로 바꾼다. 바인딩하지 않았거나 이 파일에 없는 변수면 문제를 돌려준다 */
function toFieldReference({
  alias,
  names,
  label,
}: {
  alias: VariableAlias | undefined;
  names: VariableNames;
  /** 문제 앞에 붙일 Style과 필드. 예: `Text Style body/md: fontSize` */
  label: string;
}): { ok: true; value: string } | { ok: false; problem: string } {
  if (alias === undefined) {
    return { ok: false, problem: `${label} 필드가 변수에 바인딩되지 않았다` };
  }
  const name = names.get(alias.id);
  if (name === undefined) {
    return {
      ok: false,
      problem: `${label} 필드가 이 파일의 로컬 변수가 아닌 ${alias.id}에 바인딩되어 있다`,
    };
  }
  return { ok: true, value: toTokenReference(name) };
}
