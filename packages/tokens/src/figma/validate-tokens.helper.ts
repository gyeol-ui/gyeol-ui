// figma-tokens.ts가 쓰는 순수 함수다. 규칙마다 토큰 목록을 검사해 위반을 돌려준다. Node API를 쓰지 않는다.
// 입력과 출력은 validate-tokens.helper.test.ts에서 볼 수 있다.
import {
  COLOR_SCHEMES,
  findAliasTarget,
  findComposedColor,
  findReferences,
  hasAliasData,
  hasComposedColor,
  isObject,
  isReference,
  joinTokenPath,
  type ColorScheme,
  type Token,
} from "./figma-format.helper.ts";

/** 검증 규칙의 이름. 오류 메시지에 나오고, README의 규칙 표와 같다 */
export type RuleName =
  | "token-files"
  | "token-json"
  | "primitive-real-value"
  | "semantic-alias"
  | "semantic-color"
  | "semantic-names-match"
  | "semantic-role"
  | "path-structure"
  | "kebab-case"
  | "css-name-unique"
  | "color-srgb"
  | "number-category"
  | "reference-exists"
  | "reference-no-cycle";

/** 규칙 하나를 어긴 토큰(또는 파일) 하나 */
export interface Violation {
  /** 토큰 폴더 기준 파일 경로. 예: `Semantic/light.tokens.json` */
  file: string;
  /** 토큰 경로를 `.`로 이은 것. 예: `color.gray.900`. 파일 자체의 위반(`token-files`, `token-json`)이면 빈 문자열이다 */
  path: string;
  rule: RuleName;
  /** 무엇이 잘못됐는지 사람이 읽는 설명 */
  detail: string;
}

/** 토큰 파일 하나에서 읽은 토큰 */
export interface TokenFile {
  /** 토큰 폴더 기준 파일 경로 */
  file: string;
  tokens: Token[];
}

/**
 * 토큰 파일이 정확히 `expected`의 파일들인지 검사한다. 빠진 파일과 더 있는 파일을 모두 알린다.
 * 다른 collection이나 mode를 내보낸 파일이 섞이지 않게 하려는 것이다.
 */
export function checkTokenFiles({
  files,
  expected,
}: {
  /** 있는 파일의 토큰 폴더 기준 경로 */
  files: readonly string[];
  expected: readonly string[];
}): Violation[] {
  const rule = "token-files";
  const allowed = expected.join(", ");
  return [
    ...expected
      .filter((file) => !files.includes(file))
      .map(
        (file) => ({ file, path: "", rule, detail: "파일이 없다" }) as const,
      ),
    ...files
      .filter((file) => !expected.includes(file))
      .map(
        (file) =>
          ({
            file,
            path: "",
            rule,
            detail: `토큰 폴더에는 ${allowed}만 둔다`,
          }) as const,
      ),
  ];
}

/** 다른 위반의 설명에 쓰는 토큰의 위치. 예: `Semantic/light.tokens.json alpha.90` */
const formatTokenLocation = ({
  file,
  token,
}: {
  file: string;
  token: Token;
}): string => `${file} ${joinTokenPath(token)}`;

/** `file`의 `token`이 `rule`을 어겼다는 위반을 만든다 */
const toViolation = ({
  file,
  token,
  rule,
  detail,
}: {
  file: string;
  token: Token;
  rule: RuleName;
  detail: string;
}): Violation => ({ file, path: joinTokenPath(token), rule, detail });

/** Primitive는 실제 값만 둔다. alias와 Composed Color를 쓰지 않는다. 색 값 자체의 alpha는 실제 값이라 허용한다 */
export function checkPrimitiveRealValue({
  file,
  tokens,
}: TokenFile): Violation[] {
  return tokens.flatMap((token) => {
    const rule = "primitive-real-value";
    if (isReference(token.value) || hasAliasData(token)) {
      return toViolation({
        file,
        token,
        rule,
        detail: `Primitive는 실제 값만 둔다. alias(${findAliasTarget(token) ?? "대상 없음"})를 쓸 수 없다`,
      });
    }
    if (hasComposedColor(token)) {
      return toViolation({
        file,
        token,
        rule,
        detail: "Primitive는 실제 값만 둔다. Composed Color를 쓸 수 없다",
      });
    }
    return [];
  });
}

/**
 * Semantic은 모든 칸이 Primitive나 다른 Semantic을 가리키는 alias나 Composed Color다.
 * Composed Color는 `colorArg`가 alias이고 `opacityArg`가 숫자여야 한다. 투명도 자리에 변수를 건 것은 지원하지 않는다.
 */
export function checkSemanticAlias({ file, tokens }: TokenFile): Violation[] {
  return tokens.flatMap((token) => {
    const rule = "semantic-alias";
    if (hasComposedColor(token)) {
      if (findComposedColor(token) !== undefined) return [];
      return toViolation({
        file,
        token,
        rule,
        detail:
          "Composed Color는 색 자리에 alias를, 투명도 자리에 숫자를 둔다. 투명도 자리의 변수는 지원하지 않는다",
      });
    }
    if (findAliasTarget(token) !== undefined) return [];
    return toViolation({
      file,
      token,
      rule,
      detail:
        "Semantic은 Primitive나 다른 Semantic을 가리키는 alias나 Composed Color여야 한다",
    });
  });
}

/** Semantic의 타입은 색만 허용한다 */
export function checkSemanticColor({ file, tokens }: TokenFile): Violation[] {
  return tokens.flatMap((token) =>
    token.type === "color"
      ? []
      : toViolation({
          file,
          token,
          rule: "semantic-color",
          detail: `Semantic의 $type은 color여야 한다. 지금은 ${JSON.stringify(token.type) ?? "없음"}이다`,
        }),
  );
}

/** Semantic 이름의 첫 조각에 올 수 있는 Role. 색이 칠해지는 자리다. docs/architecture.md의 Role 표와 같다 */
const ROLES = ["bg", "fg", "border", "ring-offset"] as const;

/** Role 표의 예외로 허용하는 Semantic 그룹 */
const ROLE_EXEMPT_GROUP = "alpha";

/**
 * Semantic 이름의 첫 조각은 Role이다. 이름(경로를 `-`로 이은 것)이 Role과 같거나 `Role-`로 시작해야 한다.
 * `alpha` 그룹의 토큰(`alpha.90`)은 예외로 통과한다. `ring-offset`처럼 Role만으로 된 이름도 된다.
 */
export function checkSemanticRole({ file, tokens }: TokenFile): Violation[] {
  return tokens.flatMap((token) => {
    if (token.path.length > 1 && token.path[0] === ROLE_EXEMPT_GROUP) return [];
    const name = token.path.join("-");
    return ROLES.some((role) => name === role || name.startsWith(`${role}-`))
      ? []
      : toViolation({
          file,
          token,
          rule: "semantic-role",
          detail: `Semantic 이름의 첫 조각은 Role(${ROLES.join(", ")})이어야 한다. ${ROLE_EXEMPT_GROUP} 그룹만 예외다`,
        });
  });
}

/**
 * 경로 단계 수를 검사한다. 경로는 최대 3단계이고, 그룹은 collection마다 정한 단계까지만 둔다.
 * - Primitive: 범주 / (그룹) / 이름. 2–3단계 (`spacing.4`, `color.gray.900`)
 * - Semantic: (그룹) / 이름. 1–2단계 (`bg-surface`, `alpha.90`)
 */
export function checkPathStructure({
  tokenFile: { file, tokens },
  minDepth,
  maxDepth,
  shape,
}: {
  tokenFile: TokenFile;
  minDepth: number;
  maxDepth: number;
  /** 오류 메시지에 쓰는 경로 모양. 예: `범주/(그룹)/이름` */
  shape: string;
}): Violation[] {
  return tokens.flatMap((token) =>
    token.path.length >= minDepth && token.path.length <= maxDepth
      ? []
      : toViolation({
          file,
          token,
          rule: "path-structure",
          detail: `경로는 ${shape}(${minDepth}–${maxDepth}단계)여야 한다. 지금은 ${token.path.length}단계다`,
        }),
  );
}

const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** 경로의 모든 이름 칸은 kebab-case다 */
export function checkKebabCase({ file, tokens }: TokenFile): Violation[] {
  return tokens.flatMap((token) => {
    const invalid = token.path.filter((name) => !KEBAB_CASE.test(name));
    return invalid.length === 0
      ? []
      : toViolation({
          file,
          token,
          rule: "kebab-case",
          detail: `경로의 이름 칸은 kebab-case(소문자, 숫자, -)여야 한다: ${invalid.join(", ")}`,
        });
  });
}

/**
 * 모든 Color Scheme 파일에 같은 Semantic 이름이 있어야 한다.
 * 다른 파일에는 있는데 이 파일에 없는 토큰을, 이 파일의 위반으로 알린다.
 */
export function checkSemanticNamesMatch(
  semantic: Record<ColorScheme, TokenFile>,
): Violation[] {
  const toPathSet = ({ tokens }: TokenFile): Set<string> =>
    new Set(tokens.map(joinTokenPath));
  return COLOR_SCHEMES.flatMap((colorScheme) => {
    const { file } = semantic[colorScheme];
    const own = toPathSet(semantic[colorScheme]);
    return COLOR_SCHEMES.filter((other) => other !== colorScheme).flatMap(
      (other) =>
        semantic[other].tokens
          .filter((token) => !own.has(joinTokenPath(token)))
          .map((token) =>
            toViolation({
              file,
              token,
              rule: "semantic-names-match",
              detail: `${semantic[other].file}에 있는 Semantic이 이 파일에 없다`,
            }),
          ),
    );
  });
}

/** 단위 없는 `number`를 px dimension으로 바꿀 수 있는 범주 */
const NUMBER_CATEGORIES = ["spacing", "radius"] as const;

/**
 * 값의 형식을 검사한다.
 * - 색은 `srgb` 색 객체다. 참조 문자열은 참조 대상에서 검사하므로 건너뛰고, alias와 Composed Color의 `$value`(계산한 색)는 검사한다
 * - `number`는 범주(경로의 첫 칸)가 `spacing`이나 `radius`일 때만 허용한다. 빌드가 이 범주를 보고 px를 붙인다
 */
export function checkValueFormat({ file, tokens }: TokenFile): Violation[] {
  return tokens.flatMap((token) => {
    if (isReference(token.value)) return [];
    if (
      token.type === "color" &&
      !(isObject(token.value) && token.value.colorSpace === "srgb")
    ) {
      return toViolation({
        file,
        token,
        rule: "color-srgb",
        detail: `색은 srgb 색 객체({ "colorSpace": "srgb", "components": [r, g, b] })여야 한다. 지금은 ${JSON.stringify(token.value)}이다`,
      });
    }
    if (
      token.type === "number" &&
      !NUMBER_CATEGORIES.some((category) => token.path[0] === category)
    ) {
      return toViolation({
        file,
        token,
        rule: "number-category",
        detail: `number는 범주가 ${NUMBER_CATEGORIES.join(", ")}일 때만 쓸 수 있다`,
      });
    }
    return [];
  });
}

/**
 * 참조 대상이 존재해야 한다. Semantic은 Primitive와 같은 Color Scheme 파일의 Semantic을 가리킬 수 있다.
 * alias와 Composed Color의 대상을 모두 검사한다. 그룹을 가리키면 토큰이 아니므로 없는 것으로 본다.
 */
export function checkReferenceExists({
  tokenFile: { file, tokens },
  targets,
}: {
  tokenFile: TokenFile;
  /** 가리킬 수 있는 토큰 경로 */
  targets: ReadonlySet<string>;
}): Violation[] {
  return tokens.flatMap((token) => {
    const missing = findReferences(token).filter(
      (reference) => !targets.has(reference),
    );
    return missing.length === 0
      ? []
      : toViolation({
          file,
          token,
          rule: "reference-exists",
          detail: `참조 대상 토큰이 없다: ${missing.join(", ")}`,
        });
  });
}

/**
 * 참조에 순환이 없어야 한다. 순환은 Semantic끼리만 생긴다(Primitive는 참조하지 않는다).
 * 찾은 순환을 알리는 위치는 순환에 든 토큰 중 파일에서 가장 앞의 토큰이다.
 * 한 번 다 따라간 토큰은 다시 따라가지 않으므로, 토큰을 함께 쓰는 순환이 여럿이면 일부만 나올 수 있다.
 * 순환이 하나라도 있으면 반드시 하나 이상 나온다.
 */
export function checkReferenceNoCycle({
  file,
  tokens,
}: TokenFile): Violation[] {
  const byPath = new Map(tokens.map((token) => [joinTokenPath(token), token]));
  const order = [...byPath.keys()];
  const findNextPaths = (path: string): string[] =>
    findReferences(byPath.get(path)!).filter((next) => byPath.has(next));

  const violations: Violation[] = [];
  const done = new Set<string>();
  // 깊이 우선으로 따라가며, 지금 따라가는 중인 경로(stack)로 돌아오면 순환이다
  const visit = ({
    path,
    stack,
  }: {
    path: string;
    stack: readonly string[];
  }): void => {
    if (done.has(path)) return;
    const start = stack.indexOf(path);
    if (start !== -1) {
      // 순환을 파일에서 가장 앞의 토큰부터 시작하도록 돌린다
      const found = stack.slice(start);
      const first = found.reduce((a, b) =>
        order.indexOf(a) <= order.indexOf(b) ? a : b,
      );
      const at = found.indexOf(first);
      const cycle = [...found.slice(at), ...found.slice(0, at)];
      violations.push(
        toViolation({
          file,
          token: byPath.get(cycle[0]!)!,
          rule: "reference-no-cycle",
          detail: `참조가 순환한다: ${[...cycle, cycle[0]].join(" → ")}`,
        }),
      );
      return;
    }
    for (const next of findNextPaths(path)) {
      visit({ path: next, stack: [...stack, path] });
    }
    done.add(path);
  };
  for (const path of byPath.keys()) visit({ path, stack: [] });
  return violations;
}

/**
 * CSS 변수 이름에서 접두사(`--gyeol-`)를 뺀 부분. Style Dictionary의 name/kebab처럼 경로를 `-`로 잇는다.
 * kebab-case가 아닌 이름 칸은 kebab-case 규칙이 따로 알린다.
 */
const toCssName = (token: Token): string => token.path.join("-");

/**
 * 모든 토큰의 CSS 변수 이름이 서로 달라야 한다 (`alpha.90`과 `alpha-90`은 모두 `--gyeol-alpha-90`).
 * `tokenFile`의 토큰을 앞에서부터 보며, `taken`(이미 쓰인 이름 → 그 토큰의 위치)이나 같은 파일의 앞 토큰과 겹치면 알린다.
 */
export function checkCssNameUnique({
  tokenFile: { file, tokens },
  taken,
}: {
  tokenFile: TokenFile;
  taken: ReadonlyMap<string, string>;
}): Violation[] {
  const seen = new Map(taken);
  return tokens.flatMap((token) => {
    const name = toCssName(token);
    const owner = seen.get(name);
    if (owner === undefined) {
      seen.set(name, formatTokenLocation({ file, token }));
      return [];
    }
    return toViolation({
      file,
      token,
      rule: "css-name-unique",
      detail: `CSS 변수 이름 --gyeol-${name}이 ${owner}와 겹친다`,
    });
  });
}

/** 파일의 토큰이 쓰는 CSS 변수 이름 → 그 토큰의 위치. 이름이 겹치면 앞의 토큰을 남긴다 */
export const indexCssNames = ({
  file,
  tokens,
}: TokenFile): Map<string, string> =>
  new Map(
    tokens
      .toReversed()
      .map((token) => [toCssName(token), formatTokenLocation({ file, token })]),
  );
