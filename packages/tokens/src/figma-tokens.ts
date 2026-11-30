// Figma 기본 DTCG export 파일 세 개를 읽어 검증한다. Node API를 쓰지 않는다.
// tokens 빌드, 토큰 내보내기 플러그인, figma-sync workflow가 함께 쓴다. 검증 규칙은 docs/architecture.md "스타일과 토큰"을 따른다.
import {
  COLOR_SCHEMES,
  flattenTokenGroup,
  isObject,
  joinTokenPath,
  type ColorScheme,
} from "./read-figma-export.ts";
import { checkColorSrgb } from "./figma-tokens.helper/check-color-srgb.ts";
import {
  checkCssNameUnique,
  indexCssNames,
} from "./figma-tokens.helper/check-css-name-unique.ts";
import { checkKebabCase } from "./figma-tokens.helper/check-kebab-case.ts";
import { checkNumberCategory } from "./figma-tokens.helper/check-number-category.ts";
import { checkPathStructure } from "./figma-tokens.helper/check-path-structure.ts";
import { checkPrimitiveRealValue } from "./figma-tokens.helper/check-primitive-real-value.ts";
import { checkReferenceExists } from "./figma-tokens.helper/check-reference-exists.ts";
import { checkReferenceNoCycle } from "./figma-tokens.helper/check-reference-no-cycle.ts";
import type { TokenFile, Violation } from "./figma-tokens.helper/rule.ts";
import { checkSemanticAlias } from "./figma-tokens.helper/check-semantic-alias.ts";
import { checkSemanticColor } from "./figma-tokens.helper/check-semantic-color.ts";
import { checkSemanticNamesMatch } from "./figma-tokens.helper/check-semantic-names-match.ts";
import { checkSemanticRole } from "./figma-tokens.helper/check-semantic-role.ts";
import { checkTokenFiles } from "./figma-tokens.helper/check-token-files.ts";

/** 토큰 폴더 기준 토큰 파일 경로. Figma collection의 mode 하나가 파일 하나다(`<collection>/<mode>.tokens.json`) */
export const FIGMA_TOKEN_FILES: {
  readonly primitive: string;
  readonly semantic: Readonly<Record<ColorScheme, string>>;
} = {
  primitive: "Primitive/default.tokens.json",
  semantic: {
    light: "Semantic/light.tokens.json",
    dark: "Semantic/dark.tokens.json",
  },
};

/** 토큰 폴더 기준 파일 경로(`/`로 잇는다) → 파일 내용(JSON 텍스트) */
export type FigmaTokenFiles = Readonly<Record<string, string>>;

/** collection과 mode마다 DTCG 그룹 하나. 파일 하나의 최상위 객체다 */
export interface TokenCollections {
  primitive: Record<string, unknown>;
  semantic: Record<ColorScheme, Record<string, unknown>>;
}

/** 토큰 JSON이 규칙을 어겼을 때 던지는 오류. 위반을 모두 담는다 */
export class TokenValidationError extends Error {
  readonly violations: readonly Violation[];

  constructor(violations: readonly Violation[]) {
    super(
      [
        `토큰 JSON이 규칙을 ${violations.length}곳에서 어겼다.`,
        ...violations.map(
          ({ file, path, rule, detail }) =>
            `  ${[file, path].filter(Boolean).join(" ")} [${rule}] ${detail}`,
        ),
      ].join("\n"),
    );
    this.name = "TokenValidationError";
    this.violations = violations;
  }
}

/**
 * Figma 기본 export 파일 세 개를 읽어 검증 규칙을 모두 검사하고, 파일마다 JSON 객체를 돌려준다.
 * - 파일이 정확히 {@link FIGMA_TOKEN_FILES}의 세 개가 아니면 다른 규칙을 보기 전에 `TokenValidationError`를 던진다
 * - JSON이 아니거나 최상위가 객체가 아닌 파일이 있으면 그런 파일을 모두 모아, 다른 규칙을 보기 전에 `TokenValidationError`를 던진다
 * - 나머지 규칙은 첫 위반에서 멈추지 않고 모두 모아 `TokenValidationError`로 던진다
 */
export function parseFigmaTokens(files: FigmaTokenFiles): TokenCollections {
  const fileViolations = checkTokenFiles({
    files: Object.keys(files),
    expected: [
      FIGMA_TOKEN_FILES.primitive,
      ...COLOR_SCHEMES.map((c) => FIGMA_TOKEN_FILES.semantic[c]),
    ],
  });
  if (fileViolations.length > 0) {
    throw new TokenValidationError(fileViolations);
  }

  const primitive = parseTokenJson({
    files,
    file: FIGMA_TOKEN_FILES.primitive,
  });
  const light = parseTokenJson({
    files,
    file: FIGMA_TOKEN_FILES.semantic.light,
  });
  const dark = parseTokenJson({ files, file: FIGMA_TOKEN_FILES.semantic.dark });
  if (!primitive.ok || !light.ok || !dark.ok) {
    throw new TokenValidationError(
      [primitive, light, dark].flatMap((parsed) =>
        parsed.ok ? [] : [parsed.violation],
      ),
    );
  }

  const collections: TokenCollections = {
    primitive: primitive.json,
    semantic: { light: light.json, dark: dark.json },
  };
  const violations = checkCollections(collections);
  if (violations.length > 0) throw new TokenValidationError(violations);
  return collections;
}

/**
 * 파일 하나의 JSON을 읽는다. JSON이 아니거나 최상위가 객체가 아니면 `token-json` 위반을 돌려준다.
 * 손으로 merge conflict를 풀다 남긴 표시처럼, 입력이 깨진 것도 규칙 위반으로 알린다.
 */
function parseTokenJson({
  files,
  file,
}: {
  files: FigmaTokenFiles;
  file: string;
}):
  | { ok: true; json: Record<string, unknown> }
  | { ok: false; violation: Violation } {
  const toFailure = (detail: string) =>
    ({
      ok: false,
      violation: { file, path: "", rule: "token-json", detail },
    }) as const;
  let json: unknown;
  try {
    json = JSON.parse(files[file] ?? "");
  } catch (error) {
    const reason = error instanceof Error ? `: ${error.message}` : "";
    return toFailure(`JSON을 읽지 못했다${reason}`);
  }
  if (!isObject(json)) return toFailure("최상위가 객체가 아니다");
  return { ok: true, json };
}

/** 파일 세 개의 토큰에 검증 규칙을 모두 검사한다. 위반은 파일 순서(Primitive, light, dark)로 묶는다 */
function checkCollections(collections: TokenCollections): Violation[] {
  const primitive = toTokenFile({
    file: FIGMA_TOKEN_FILES.primitive,
    group: collections.primitive,
  });
  const semantic: Record<ColorScheme, TokenFile> = {
    light: toTokenFile({
      file: FIGMA_TOKEN_FILES.semantic.light,
      group: collections.semantic.light,
    }),
    dark: toTokenFile({
      file: FIGMA_TOKEN_FILES.semantic.dark,
      group: collections.semantic.dark,
    }),
  };

  const violations = [
    ...checkPrimitiveRealValue(primitive),
    ...checkPathStructure({
      tokenFile: primitive,
      minDepth: 2,
      maxDepth: 3,
      shape: "범주/(그룹)/이름",
    }),
    ...checkKebabCase(primitive),
    ...checkColorSrgb(primitive),
    ...checkNumberCategory(primitive),
    ...checkCssNameUnique({ tokenFile: primitive, taken: new Map() }),
    ...COLOR_SCHEMES.flatMap((colorScheme) => [
      ...checkSemanticAlias(semantic[colorScheme]),
      ...checkSemanticColor(semantic[colorScheme]),
      ...checkSemanticRole(semantic[colorScheme]),
      ...checkPathStructure({
        tokenFile: semantic[colorScheme],
        minDepth: 1,
        maxDepth: 2,
        shape: "(그룹)/이름",
      }),
      ...checkKebabCase(semantic[colorScheme]),
      ...checkColorSrgb(semantic[colorScheme]),
      ...checkNumberCategory(semantic[colorScheme]),
      ...checkReferenceExists({
        tokenFile: semantic[colorScheme],
        targets: new Set(
          [...primitive.tokens, ...semantic[colorScheme].tokens].map(
            joinTokenPath,
          ),
        ),
      }),
      ...checkReferenceNoCycle(semantic[colorScheme]),
      // Color Scheme마다 Primitive와 함께 한 CSS 파일에 나오므로 Primitive 이름과도 겹치면 안 된다
      ...checkCssNameUnique({
        tokenFile: semantic[colorScheme],
        taken: indexCssNames(primitive),
      }),
    ]),
    ...checkSemanticNamesMatch(semantic),
  ];

  // 같은 파일 안에서는 규칙을 검사한 순서를 지킨다
  const fileOrder = [primitive, ...COLOR_SCHEMES.map((c) => semantic[c])].map(
    ({ file }) => file,
  );
  return violations.toSorted(
    (a, b) => fileOrder.indexOf(a.file) - fileOrder.indexOf(b.file),
  );
}

/** 파일의 최상위 객체를 토큰 목록으로 펼친다 */
const toTokenFile = ({
  file,
  group,
}: {
  file: string;
  group: Record<string, unknown>;
}): TokenFile => ({
  file,
  tokens: flattenTokenGroup({ group, path: [], inheritedType: undefined }),
});
