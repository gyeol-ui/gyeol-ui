import {
  COLOR_SCHEMES,
  FIGMA_TOKEN_FILES,
  type ColorScheme,
} from "./figma-token-files.ts";
import {
  flattenTokenGroup,
  isObject,
  joinTokenPath,
} from "./read-figma-export.ts";
import { checkColorSrgb } from "./parse-figma-tokens.helper/check-color-srgb.ts";
import {
  checkCssNameUnique,
  indexCssNames,
} from "./parse-figma-tokens.helper/check-css-name-unique.ts";
import { checkKebabCase } from "./parse-figma-tokens.helper/check-kebab-case.ts";
import { checkNumberCategory } from "./parse-figma-tokens.helper/check-number-category.ts";
import { checkPathStructure } from "./parse-figma-tokens.helper/check-path-structure.ts";
import { checkPrimitiveRealValue } from "./parse-figma-tokens.helper/check-primitive-real-value.ts";
import { checkPrimitiveType } from "./parse-figma-tokens.helper/check-primitive-type.ts";
import { checkDurationMs } from "./parse-figma-tokens.helper/check-duration-ms.ts";
import { checkEasingCss } from "./parse-figma-tokens.helper/check-easing-css.ts";
import { checkReferenceExists } from "./parse-figma-tokens.helper/check-reference-exists.ts";
import { checkReferenceNoCycle } from "./parse-figma-tokens.helper/check-reference-no-cycle.ts";
import {
  ValidationError,
  type TokenFile,
  type TokenViolation,
} from "./@shared/violation.ts";
import { checkSemanticAlias } from "./parse-figma-tokens.helper/check-semantic-alias.ts";
import { checkSemanticColor } from "./parse-figma-tokens.helper/check-semantic-color.ts";
import { checkSemanticNamesMatch } from "./parse-figma-tokens.helper/check-semantic-names-match.ts";
import { checkSemanticRole } from "./parse-figma-tokens.helper/check-semantic-role.ts";
import { checkTokenFiles } from "./parse-figma-tokens.helper/check-token-files.ts";
import { checkShadowColor } from "./parse-figma-tokens.helper/check-shadow-color.ts";
import { checkShadowInset } from "./parse-figma-tokens.helper/check-shadow-inset.ts";
import { checkStyleSemanticTarget } from "./parse-figma-tokens.helper/check-style-semantic-target.ts";
import { checkStylePath } from "./parse-figma-tokens.helper/check-style-path.ts";
import { checkStyleReference } from "./parse-figma-tokens.helper/check-style-reference.ts";
import { checkStyleType } from "./parse-figma-tokens.helper/check-style-type.ts";
import { checkTypographyFontFamily } from "./parse-figma-tokens.helper/check-typography-font-family.ts";
import { checkTypographyLineHeight } from "./parse-figma-tokens.helper/check-typography-line-height.ts";
import type { FileBundle } from "./@shared/file-bundle.type.ts";

/** 토큰 폴더 기준 파일 경로(`/`로 잇는다) → 파일 내용(JSON 텍스트) */
export type FigmaTokenFiles = FileBundle;

/** collection과 mode마다 DTCG 그룹 하나. 파일 하나의 최상위 객체다 */
export interface TokenCollections {
  primitive: Record<string, unknown>;
  semantic: Record<ColorScheme, Record<string, unknown>>;
  /** Text Style과 Effect Style을 담은 DTCG 그룹. Style 파일이 없으면 빈 객체다 */
  style: Record<string, unknown>;
}

/** 토큰 JSON이 규칙을 어겼을 때 던지는 오류. 위반을 모두 담는다 */
export class TokenValidationError extends ValidationError<TokenViolation> {
  constructor(violations: readonly TokenViolation[]) {
    super({ subject: "토큰 JSON이", violations });
    this.name = "TokenValidationError";
  }
}

/** {@link safeParseFigmaTokens}의 결과 */
export type FigmaTokensParseResult =
  | { ok: true; collections: TokenCollections }
  | { ok: false; violations: TokenViolation[] };

/**
 * Figma 기본 export 파일 세 개와 Style 파일(있으면)을 읽어 검증 규칙을 모두 검사하고, 파일마다 JSON 객체를 돌려준다.
 * 검사는 {@link safeParseFigmaTokens}와 같다. 위반이 있으면 모두 담은 `TokenValidationError`를 던진다.
 * 검증 실패가 곧 멈춰야 할 상황인 곳(빌드, 저장소의 파일 비교)에서 쓴다.
 */
export function parseFigmaTokens(files: FigmaTokenFiles): TokenCollections {
  const result = safeParseFigmaTokens(files);
  if (!result.ok) throw new TokenValidationError(result.violations);
  return result.collections;
}

/**
 * {@link parseFigmaTokens}와 같은 검사를 하고, 위반을 던지지 않고 결과로 돌려준다.
 * 실패를 사용자에게 보여 주는 경계(플러그인 화면, workflow 진입)에서 쓴다.
 * - 파일이 {@link FIGMA_TOKEN_FILES}의 Primitive, Semantic 세 개와 (있으면) Style이 아니면 다른 규칙을 보기 전에 그 위반만 돌려준다.
 *   Style은 첫 동기화 전까지 없어도 된다
 * - JSON이 아니거나 최상위가 객체가 아닌 파일이 있으면 그런 파일을 모두 모아, 다른 규칙을 보기 전에 돌려준다
 * - 나머지 규칙은 첫 위반에서 멈추지 않고 모두 모아 돌려준다
 */
export function safeParseFigmaTokens(
  files: FigmaTokenFiles,
): FigmaTokensParseResult {
  const fileViolations = checkTokenFiles({
    files: Object.keys(files),
    expected: [
      FIGMA_TOKEN_FILES.primitive,
      ...COLOR_SCHEMES.map((c) => FIGMA_TOKEN_FILES.semantic[c]),
    ],
    optional: [FIGMA_TOKEN_FILES.style],
  });
  if (fileViolations.length > 0) {
    return { ok: false, violations: fileViolations };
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
  const style =
    files[FIGMA_TOKEN_FILES.style] === undefined
      ? ({ ok: true, json: {} } as const)
      : parseTokenJson({ files, file: FIGMA_TOKEN_FILES.style });
  if (!primitive.ok || !light.ok || !dark.ok || !style.ok) {
    return {
      ok: false,
      violations: [primitive, light, dark, style].flatMap((parsed) =>
        parsed.ok ? [] : [parsed.violation],
      ),
    };
  }

  const collections: TokenCollections = {
    primitive: primitive.json,
    semantic: { light: light.json, dark: dark.json },
    style: style.json,
  };
  const violations = checkCollections(collections);
  if (violations.length > 0) return { ok: false, violations };
  return { ok: true, collections };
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
  | { ok: false; violation: TokenViolation } {
  const toFailure = (detail: string) =>
    ({
      ok: false,
      violation: { file, rule: "token-json", detail },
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

/** 파일마다 토큰에 검증 규칙을 모두 검사한다. 위반은 파일 순서(Primitive, light, dark, Style)로 묶는다 */
function checkCollections(collections: TokenCollections): TokenViolation[] {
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
  const style = toTokenFile({
    file: FIGMA_TOKEN_FILES.style,
    group: collections.style,
  });

  const violations = [
    ...checkPrimitiveRealValue(primitive),
    ...checkPrimitiveType(primitive),
    ...checkPathStructure({
      tokenFile: primitive,
      minDepth: 2,
      maxDepth: 3,
      shape: "범주/(그룹)/이름",
    }),
    ...checkKebabCase(primitive),
    ...checkColorSrgb(primitive),
    ...checkNumberCategory(primitive),
    ...checkDurationMs(primitive),
    ...checkEasingCss(primitive),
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
    ...checkStyleType(style),
    ...checkStylePath(style),
    ...checkKebabCase(style),
    ...checkShadowInset(style),
    ...checkStyleReference(style),
    ...checkTypographyFontFamily(style),
    ...checkTypographyLineHeight({
      tokenFile: style,
      referable: primitive.tokens,
    }),
    ...checkShadowColor(style),
    ...checkStyleSemanticTarget({
      tokenFile: style,
      semantic: new Set(semantic.light.tokens.map(joinTokenPath)),
    }),
    // Style은 Primitive와, 그림자 색으로 Semantic을 가리킨다. Semantic 이름은 light와 dark가 같으므로(semantic-names-match) light에서 찾는다
    ...checkReferenceExists({
      tokenFile: style,
      targets: new Set(
        [...primitive.tokens, ...semantic.light.tokens].map(joinTokenPath),
      ),
    }),
    // Style은 Primitive, light Semantic과 함께 :root에 나온다
    ...checkCssNameUnique({
      tokenFile: style,
      taken: new Map([
        ...indexCssNames(primitive),
        ...indexCssNames(semantic.light),
      ]),
    }),
  ];

  // 같은 파일 안에서는 규칙을 검사한 순서를 지킨다
  const fileOrder = [
    primitive,
    ...COLOR_SCHEMES.map((c) => semantic[c]),
    style,
  ].map(({ file }) => file);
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
