// Figma 기본 DTCG export 파일 세 개를 읽어 검증하고, Style Dictionary 입력으로 바꾼다. Node API를 쓰지 않는다.
// tokens 빌드, 토큰 내보내기 플러그인, figma-sync workflow가 함께 쓴다. 검증 규칙은 docs/architecture.md "스타일과 토큰"을 따른다.
import {
  COLOR_SCHEMES,
  flattenTokenGroup,
  isObject,
  joinTokenPath,
  toStyleDictionaryGroup,
  type ColorScheme,
} from "./figma-format.helper.ts";
import {
  checkCssNameUnique,
  checkKebabCase,
  checkPathStructure,
  checkPrimitiveRealValue,
  checkReferenceExists,
  checkReferenceNoCycle,
  checkSemanticAlias,
  checkSemanticColor,
  checkSemanticNamesMatch,
  checkSemanticRole,
  checkTokenFiles,
  checkValueFormat,
  indexCssNames,
  type TokenFile,
  type Violation,
} from "./validate-tokens.helper.ts";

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
 * - JSON이 아니거나 최상위가 객체가 아니면 규칙 위반이 아니라 일반 오류로 실패한다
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

  const collections: TokenCollections = {
    primitive: parseTokenJson({ files, file: FIGMA_TOKEN_FILES.primitive }),
    semantic: {
      light: parseTokenJson({ files, file: FIGMA_TOKEN_FILES.semantic.light }),
      dark: parseTokenJson({ files, file: FIGMA_TOKEN_FILES.semantic.dark }),
    },
  };
  const violations = checkCollections(collections);
  if (violations.length > 0) throw new TokenValidationError(violations);
  return collections;
}

/**
 * 검증한 collection을 Style Dictionary가 읽는 DTCG로 바꾼다.
 * collection을 넘는 alias는 참조 문자열로, `number`는 px dimension으로 바꾸고, 색은 소수점 4자리로 반올림한다.
 * Composed Color는 `$value`(계산한 색)와 `com.figma.composedColor`를 그대로 두므로, 출력할 때 `findComposedColor`로 읽는다.
 */
export function toStyleDictionaryTokens(
  collections: TokenCollections,
): TokenCollections {
  return {
    primitive: toStyleDictionaryGroup(collections.primitive),
    semantic: {
      light: toStyleDictionaryGroup(collections.semantic.light),
      dark: toStyleDictionaryGroup(collections.semantic.dark),
    },
  };
}

/** 파일 하나의 JSON을 읽는다. JSON이 아니거나 최상위가 객체가 아니면 파일 이름을 담은 오류로 실패한다 */
function parseTokenJson({
  files,
  file,
}: {
  files: FigmaTokenFiles;
  file: string;
}): Record<string, unknown> {
  let json: unknown;
  try {
    json = JSON.parse(files[file] ?? "");
  } catch (error) {
    throw new Error(`${file}: JSON을 읽지 못했다`, { cause: error });
  }
  if (!isObject(json)) {
    throw new Error(`${file}: 최상위가 객체가 아니다`);
  }
  return json;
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
    ...checkValueFormat(primitive),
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
      ...checkValueFormat(semantic[colorScheme]),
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
