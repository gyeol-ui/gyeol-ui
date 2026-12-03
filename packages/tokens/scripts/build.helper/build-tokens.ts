import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import StyleDictionary from "style-dictionary";
import type {
  DesignTokens,
  Dictionary,
  File,
  FormatFn,
  PlatformConfig,
  TransformedToken,
} from "style-dictionary/types";
import { transformGroups, transforms } from "style-dictionary/enums";
import { formattedVariables } from "style-dictionary/utils";
import {
  findTypographyField,
  formatColorMix,
  formatTsModule,
  hasTokenAtPath,
  mergeTokenGroups,
  toStyleDictionaryTokens,
  wrapInColorSchemeBlock,
  type SelectorChain,
  type TsEntry,
} from "./build-tokens.helper.ts";
import {
  COLOR_SCHEMES,
  findComposedColor,
  isObject,
  parseFigmaTokens,
  type ColorScheme,
  type ComposedColor,
  type FigmaTokenFiles,
  type TokenCollections,
  type TypographyField,
} from "@gyeol-ui/figma-export";

export interface BuildResult {
  /** `tokens.css`의 내용 */
  css: string;
  /** 패키지 TS 진입점(`tokens`, `values`)의 소스 */
  ts: string;
  /** 공개 토큰 목록 `tokens.json`의 내용. 항목은 {@link PublicToken}이다 */
  json: string;
}

/**
 * 공개 토큰 목록(`tokens.json`)의 항목 하나. 범위는 공개 API와 같다: Semantic 전부, 색이 아닌 Primitive(`spacing`, `radius`, `border`, `outline`, `motion`, `font`, `shadow`), Text Style, Effect Style.
 * 다른 패키지(예: `@gyeol-ui/tailwind`)는 이 목록으로만 토큰을 안다.
 */
export type PublicToken = PublicValueToken | PublicTypographyToken;

/** CSS 변수 하나에 값이 담긴 토큰 */
export interface PublicValueToken {
  /** DTCG 경로. 예: `bg-surface`, `alpha.90`, `spacing.4`, `motion.duration.fast`, `font.family.sans`, `shadow.raised` */
  path: string;
  type: (typeof PUBLIC_TOKEN_TYPES)[number];
  /** 예: `--gyeol-bg-surface` */
  cssVariable: string;
}

/** Text Style. 필드마다 CSS 변수가 따로 있다 */
export interface PublicTypographyToken {
  /** DTCG 경로. 예: `typography.body.md` */
  path: string;
  type: "typography";
  /** 필드 이름 → CSS 변수 이름. 예: `{ fontSize: "--gyeol-typography-body-md-font-size", … }` */
  cssVariables: Record<TypographyField, string>;
}

const PREFIX = "gyeol";

/**
 * Color Scheme마다 Semantic을 출력하는 CSS 블록의 selector다.
 * dark는 OS 설정(media query)과 data-color-scheme 속성, 두 블록에 같은 내용을 출력한다.
 *
 * data-color-scheme 속성은 `<html>`에서만 지원하므로 모든 selector를 `:root`로 묶는다.
 * 하위 요소에 붙인 속성은 어느 블록에도 맞지 않아 부모의 값을 물려받는다.
 * `:root[data-color-scheme="dark"]`는 명시도가 (0,2,0)이라 light `:root`(0,1,0)를 블록 순서와 관계없이 이긴다.
 */
const SCHEME_SELECTORS: Record<ColorScheme, readonly SelectorChain[]> = {
  light: [[":root"]],
  dark: [
    [
      "@media (prefers-color-scheme: dark)",
      ':root:not([data-color-scheme="light"])',
    ],
    [':root[data-color-scheme="dark"]'],
  ],
};

/**
 * 토큰 원본(`original`)의 `com.figma.composedColor`에서 Composed Color를 찾는다. Composed Color가 아니면 undefined다.
 * 원본에서 읽는 이유: applyColorMix가 바꾼 토큰은 `original.$value`가 참조 문자열이 되지만 `$extensions`는 그대로다.
 */
const findTokenComposedColor = (
  token: TransformedToken,
): ComposedColor | undefined =>
  findComposedColor({
    path: token.path,
    type: token.$type,
    value: token.original.$value,
    extensions: token.original.$extensions,
  });

/** Composed Color 토큰인지 판단한다 */
const isComposedColor = (token: TransformedToken): boolean =>
  findTokenComposedColor(token) !== undefined;

/**
 * Composed Color 토큰을 `color-mix()`로 출력하도록 바꾼다. 다른 토큰은 그대로 돌려준다.
 */
function applyColorMix({
  token,
  dictionary,
}: {
  token: TransformedToken;
  dictionary: Dictionary;
}): TransformedToken {
  const composed = findTokenComposedColor(token);
  if (!composed) return token;
  const ref = `{${composed.target}}`;
  // 함께 넘긴 Primitive는 filter로 빠지므로 filter 전 토큰에서 찾는다
  const target = dictionary.unfilteredTokenMap?.get(ref);
  // 참조 대상이 없으면 검증 규칙(reference-exists)으로 먼저 실패하므로 여기에는 오지 않는다. 타입을 좁히는 가드다
  if (!target) {
    throw new Error(
      `${token.path.join(".")}: Composed Color의 참조 대상 ${composed.target}가 없다`,
    );
  }
  return {
    ...token,
    // 출력할 값. 원본 $value에 적힌 계산된 색(rgba) 대신 참조 대상 변수를 섞는다
    $value: formatColorMix({
      variable: target.name,
      opacity: composed.opacity,
    }),
    // 블록 안에서 변수 줄의 순서를 다른 참조 토큰과 같은 규칙으로 정하려고 원본 값을 ref로 바꾼다.
    //
    // formattedVariables는 outputReferences를 켜면, 참조되는 토큰을 참조하는 토큰보다 앞에 두도록 정렬한다(sortByReference).
    //   예: --gyeol-bg-hover: var(--gyeol-bg-surface)는 --gyeol-bg-surface 뒤에 나온다.
    // 이때 토큰이 참조하는지는 original.$value가 "{bg-surface}" 같은 참조 문자열인지로만 판단한다.
    //
    // Composed Color의 original.$value는 계산된 색 객체다. 그대로 두면 참조가 없는 토큰으로 여겨,
    // 참조하는 토큰 모두보다 앞, 즉 블록 맨 앞으로 옮겨진다.
    //   예: light 블록에서 --gyeol-alpha-90이 자기가 가리키는 --gyeol-bg-surface보다 먼저 나온다.
    // ref를 넣으면 bg-surface를 참조하는 토큰으로 여겨 다른 참조 토큰처럼 원본 순서를 지키고, bg-surface 뒤에 나온다.
    //
    // 출력 값은 바뀌지 않는다. outputReferences 함수가 이 토큰을 빼므로 ref가 var()로 바뀌지 않고 위의 $value가 나온다.
    // CSS 변수는 선언 순서와 관계없이 풀리므로 순서는 읽기 위한 것이다.
    original: { ...token.original, $value: ref },
  };
}

/**
 * css/variables와 같은 변수 줄을 `selectors` 블록 안에 내되, 맨 앞에 CSS color-scheme 속성을 넣고
 * 헤더를 출력하지 않는다. 헤더는 Primitive 블록(파일 맨 위)에만 남긴다.
 * 변수 줄은 Style Dictionary가 만들고, 블록으로 감싸는 일은 wrapInColorSchemeBlock이 한다.
 */
const createColorSchemeFormat =
  ({
    colorScheme,
    selectors,
  }: {
    colorScheme: ColorScheme;
    selectors: SelectorChain;
  }): FormatFn =>
  ({ dictionary }) =>
    wrapInColorSchemeBlock({
      colorScheme,
      selectors,
      variables: formattedVariables({
        format: "css",
        dictionary: {
          ...dictionary,
          allTokens: dictionary.allTokens.map((token) =>
            applyColorMix({ token, dictionary }),
          ),
        },
        // Composed Color는 원본 값을 var()로 바꾸지 않고 applyColorMix가 만든 color-mix()를 그대로 출력한다
        outputReferences: (token) => !isComposedColor(token),
        usesDtcg: true,
        formatting: { indentation: "" },
      }),
    });

/**
 * TS `tokens`에 넣을 토큰 목록을 만든다. 값은 CSS 변수 참조다.
 * Style Dictionary의 JS/TS 기본 format은 참조를 출력하지 못하므로 직접 만든다.
 * 문자열이 아니라 목록을 돌려주고, Primitive와 Semantic의 목록을 합쳐 TS로 쓰는 일은 formatTsModule이 한다.
 */
const toTsReferences: FormatFn = ({ dictionary }): TsEntry[] =>
  dictionary.allTokens.map((token) => ({
    path: token.path,
    value: `var(--${token.name})`,
  }));

/**
 * Semantic 토큰의 실제 색을 꺼낸다. Style Dictionary가 참조를 끝까지 풀어 `color/css`로 바꾼 `$value`(hex나 rgba())다.
 * Composed Color는 원본 `$value`에 Figma가 계산한 색(alpha 포함)이 적혀 있으므로 그 색이 rgba()로 나온다.
 */
function getSemanticValue(token: TransformedToken): string {
  const value: unknown = token.$value;
  if (typeof value !== "string") {
    throw new Error(`${token.path.join(".")}: 실제 색을 풀지 못했다`);
  }
  return value;
}

/** TS `values`의 Color Scheme 하나에 넣을 토큰 목록을 만든다. 값은 실제 색이다 */
const toTsValues: FormatFn = ({ dictionary }): TsEntry[] =>
  dictionary.allTokens.map((token) => ({
    path: token.path,
    value: getSemanticValue(token),
  }));

/** CSS 변수 하나짜리 공개 토큰의 `type`으로 쓸 수 있는 값인지 판단한다 */
const isPublicValueType = (type: unknown): type is PublicValueToken["type"] =>
  PUBLIC_TOKEN_TYPES.some((candidate) => candidate === type);

/**
 * 토큰마다 공개 토큰 목록의 항목을 만든다.
 * Text Style을 펼친 다섯 필드 토큰(`typography.body.md.font-size` 등)은 항목 하나(`typography.body.md`)로 합친다. 그 항목은 첫 필드 토큰이 있던 자리에 둔다.
 */
const toPublicTokens: FormatFn = ({ dictionary }): PublicToken[] => {
  // Text Style 경로 → 필드 이름 → CSS 변수. Text Style의 자리를 먼저 잡아 두고, 다섯 필드를 다 모은 뒤 항목으로 바꾼다
  const typographyFields = new Map<
    string,
    Partial<Record<TypographyField, string>>
  >();
  const slots: (PublicValueToken | { typographyPath: string })[] = [];
  for (const token of dictionary.allTokens) {
    const field = findTypographyField(token.$extensions);
    if (field !== undefined) {
      const typographyPath = token.path.slice(0, -1).join(".");
      const fields = typographyFields.get(typographyPath) ?? {};
      if (!typographyFields.has(typographyPath)) {
        typographyFields.set(typographyPath, fields);
        slots.push({ typographyPath });
      }
      fields[field] = `--${token.name}`;
      continue;
    }
    const path = token.path.join(".");
    // 타입을 좁히는 가드다
    if (!isPublicValueType(token.$type)) {
      throw new Error(
        `${path}: 공개 토큰 목록에 넣을 수 없는 $type ${String(token.$type)}`,
      );
    }
    slots.push({ path, type: token.$type, cssVariable: `--${token.name}` });
  }
  return slots.map((slot) =>
    "typographyPath" in slot
      ? toPublicTypographyToken({
          path: slot.typographyPath,
          fields: typographyFields.get(slot.typographyPath) ?? {},
        })
      : slot,
  );
};

/**
 * Text Style 하나의 필드별 CSS 변수를 공개 토큰 항목으로 만든다. 다섯 필드 중 하나라도 없으면 실패한다(타입을 좁히는 가드).
 */
function toPublicTypographyToken({
  path,
  fields,
}: {
  path: string;
  fields: Partial<Record<TypographyField, string>>;
}): PublicTypographyToken {
  const { fontFamily, fontSize, fontWeight, lineHeight, letterSpacing } =
    fields;
  if (
    fontFamily === undefined ||
    fontSize === undefined ||
    fontWeight === undefined ||
    lineHeight === undefined ||
    letterSpacing === undefined
  ) {
    throw new Error(`${path}: Text Style의 필드가 빠졌다`);
  }
  return {
    path,
    type: "typography",
    cssVariables: {
      fontFamily,
      fontSize,
      fontWeight,
      lineHeight,
      letterSpacing,
    },
  };
}

/**
 * CSS 변수 하나짜리 공개 토큰의 `type`. `dimension`은 원본의 `number`를, `fontFamily`는 `string`을, `fontWeight`는 `font.weight`의 `number`를 바꾼 것이다.
 * `shadow`는 Effect Style이고, CSS 변수 하나에 `box-shadow` 값 전체가 담긴다
 */
const PUBLIC_TOKEN_TYPES = [
  "color",
  "dimension",
  "duration",
  "easing",
  "fontFamily",
  "fontWeight",
  "shadow",
] as const;

/** TS 토큰 목록을 만드는 format의 등록 이름 */
const TS_FORMAT = {
  references: "gyeol/ts/references",
  values: "gyeol/ts/values",
} as const;

/** 공개 토큰 목록을 만드는 format의 등록 이름 */
const JSON_FORMAT = "gyeol/json/public-tokens";

/** TS와 JSON의 목록을 만드는 format. 문자열이 아니라 목록을 돌려준다 */
const LIST_FORMATS = {
  [TS_FORMAT.references]: toTsReferences,
  [TS_FORMAT.values]: toTsValues,
  [JSON_FORMAT]: toPublicTokens,
};

/** Primitive와 Semantic 빌드가 함께 쓰는 플랫폼 설정. CSS와 TS 모두 이름과 값을 같은 transform으로 만든다. 만들 파일 목록만 다르다 */
const configurePlatform = (files: File[]): PlatformConfig => ({
  prefix: PREFIX,
  // 실제로 일하는 transform은 name/kebab(이름), color/css(hex, rgba()), size/rem(dimension)이다.
  // size/rem은 이름과 달리 px를 rem으로 바꾸지 않는다. unit이 적혀 있으면 그대로 붙이고
  // ({16, "px"} → "16px"), unit 없는 숫자에만 "rem"을 붙인다. 토큰은 모두 px로 쓰므로 px로 나온다.
  // size/px를 직접 고르지 않는 이유: size/px는 unit을 무시해 {1.5, "rem"}도 "1.5px"로 출력한다.
  transforms: CSS_TRANSFORMS,
  files,
});

/**
 * `css` transformGroup에서 time/seconds만 뺀 transform 목록.
 * time/seconds는 duration을 초(`0.1s`)로 바꾸는데, 토큰은 Figma와 같은 ms로 출력한다.
 * duration은 toStyleDictionaryTokens가 이미 `100ms` 문자열로 바꿔 둔다.
 */
const CSS_TRANSFORMS: string[] = (
  StyleDictionary.hooks.transformGroups[transformGroups.css] ?? []
).filter((name) => name !== transforms.timeSeconds);

const formatOutputs = async (sd: StyleDictionary): Promise<string[]> => {
  const files = await sd.formatPlatform("css");
  return files.map(({ output }) => {
    if (typeof output !== "string") {
      throw new Error("Style Dictionary가 CSS를 만들지 못했다");
    }
    return output;
  });
};

/** 목록을 만드는 format(`LIST_FORMATS`)만 쓰는 플랫폼을 format하고, 파일마다 format이 돌려준 목록을 꺼낸다. formatOutputs와 같은 일을 목록에 한다 */
async function formatListOutputs<T>(
  sd: StyleDictionary,
  platform: "ts" | "json",
): Promise<T[][]> {
  const files = await sd.formatPlatform(platform);
  return files.map(({ output }) => {
    if (!Array.isArray(output)) {
      throw new Error(`Style Dictionary가 ${platform} 목록을 만들지 못했다`);
    }
    return output;
  });
}

/**
 * Primitive를 실제 값으로, Style을 필드마다 가리키는 변수의 `var()` 참조로 `:root`에 출력한다. 파일 맨 위의 자동 생성 헤더도 여기서 나온다.
 * TS `tokens`와 공개 토큰 목록에는 공개 API인 Primitive와 Style만 넣는다.
 *
 * Effect Style의 색은 Semantic(`shadow-default`)을 가리키므로, 참조를 풀 대상으로 light Semantic을 함께 넘기고 filter로 출력에서 뺀다.
 * Semantic 이름은 light와 dark가 같으므로(semantic-names-match) 어느 쪽이든 `var()` 이름은 같다.
 * `:root`에서 정의한 `--gyeol-shadow-raised`는 같은 `:root`의 Color Scheme 블록이 정한 `--gyeol-shadow-default`로 풀리므로 Color Scheme을 따른다.
 */
async function buildRoot({
  primitive,
  style,
  semantic,
}: {
  primitive: Record<string, unknown>;
  style: Record<string, unknown>;
  /** 참조를 풀 대상으로만 쓰는 Semantic. 출력하지 않는다 */
  semantic: Record<string, unknown>;
}): Promise<{
  css: string;
  tsReferences: TsEntry[];
  publicTokens: PublicToken[];
}> {
  // 공개 API인 Primitive와 Style만 고른다. Semantic은 참조를 풀 대상으로만 넘긴 것이라 뺀다.
  // Primitive 색도 공개 API가 아니므로 Primitive는 색이 아닌 것(spacing, radius, border, outline, motion, font, shadow)이다
  const isRootToken = (token: TransformedToken): boolean =>
    !hasTokenAtPath({ group: semantic, path: token.path });
  const isPublicRootToken = (token: TransformedToken): boolean =>
    isRootToken(token) && token.$type !== "color";

  const sd = new StyleDictionary({
    // 검증 규칙(css-name-unique)으로 Primitive, Style, Semantic의 토큰 경로는 겹치지 않는다. 그룹 이름(`shadow`)만 겹칠 수 있어 깊게 합친다
    tokens: toDesignTokens(
      mergeTokenGroups({
        base: mergeTokenGroups({ base: primitive, override: style }),
        override: semantic,
      }),
    ),
    log: { verbosity: "silent" },
    hooks: { formats: LIST_FORMATS },
    platforms: {
      css: configurePlatform([
        // Primitive는 참조가 없어 실제 값이, Style 필드는 var() 참조가 나온다
        {
          format: "css/variables",
          filter: isRootToken,
          options: { outputReferences: true },
        },
      ]),
      ts: configurePlatform([
        { format: TS_FORMAT.references, filter: isPublicRootToken },
      ]),
      json: configurePlatform([
        { format: JSON_FORMAT, filter: isPublicRootToken },
      ]),
    },
  });
  const [css] = await formatOutputs(sd);
  const [tsReferences] = await formatListOutputs<TsEntry>(sd, "ts");
  const [publicTokens] = await formatListOutputs<PublicToken>(sd, "json");
  if (
    css === undefined ||
    tsReferences === undefined ||
    publicTokens === undefined
  ) {
    throw new Error("Style Dictionary가 Primitive 결과를 만들지 못했다");
  }
  return { css, tsReferences, publicTokens };
}

/**
 * Color Scheme 하나의 Semantic을 CSS에는 `var()` 참조로, TS에는 참조와 실제 색으로 쓰고, 공개 토큰 목록의 항목을 만든다.
 *
 * Primitive는 참조를 풀 대상으로 Semantic과 합쳐 넘긴다. 합친 토큰은 모두 출력되므로,
 * filter로 Semantic에 있는 토큰만 출력한다.
 * 출력에서 빠진 Primitive를 가리킨다는 "filtered out token references" 경고가 나지만 의도한 동작이고,
 * 로그를 silent로 꺼서 보이지 않는다.
 */
async function buildSemantic({
  tokens,
  colorScheme,
}: {
  tokens: TokenCollections;
  colorScheme: ColorScheme;
}): Promise<{
  cssBlocks: string[];
  tsReferences: TsEntry[];
  tsValues: TsEntry[];
  publicTokens: PublicToken[];
}> {
  // 블록마다 selector가 달라 format을 블록마다 만든다.
  // 파일 설정의 format은 타입상 함수도 받지만 5.8은 등록된 이름만 찾으므로 이름을 붙여 등록한다.
  const formats = SCHEME_SELECTORS[colorScheme].map((selectors, index) => ({
    name: `gyeol/css/${colorScheme}-${index}`,
    format: createColorSchemeFormat({ colorScheme, selectors }),
  }));

  const semantic = tokens.semantic[colorScheme];
  const isSemanticToken = (token: TransformedToken): boolean =>
    hasTokenAtPath({ group: semantic, path: token.path });

  const sd = new StyleDictionary({
    // 검증 규칙(css-name-unique)으로 Primitive와 Semantic의 토큰 경로는 겹치지 않는다. 그룹 이름만 겹칠 수 있어 깊게 합친다
    tokens: toDesignTokens(
      mergeTokenGroups({ base: tokens.primitive, override: semantic }),
    ),
    log: { verbosity: "silent" },
    hooks: {
      formats: {
        ...Object.fromEntries(formats.map((f) => [f.name, f.format])),
        ...LIST_FORMATS,
      },
    },
    platforms: {
      css: configurePlatform(
        formats.map(({ name }) => ({
          format: name,
          filter: isSemanticToken,
        })),
      ),
      ts: configurePlatform(
        [TS_FORMAT.references, TS_FORMAT.values].map((format) => ({
          format,
          filter: isSemanticToken,
        })),
      ),
      json: configurePlatform([
        { format: JSON_FORMAT, filter: isSemanticToken },
      ]),
    },
  });
  const [tsReferences, tsValues] = await formatListOutputs<TsEntry>(sd, "ts");
  const [publicTokens] = await formatListOutputs<PublicToken>(sd, "json");
  if (
    tsReferences === undefined ||
    tsValues === undefined ||
    publicTokens === undefined
  ) {
    throw new Error("Style Dictionary가 Semantic 결과를 만들지 못했다");
  }
  return {
    cssBlocks: await formatOutputs(sd),
    tsReferences,
    tsValues,
    publicTokens,
  };
}

/**
 * 토큰 폴더(Figma 기본 export 파일 `Primitive/default.tokens.json`, `Semantic/light.tokens.json`, `Semantic/dark.tokens.json`과
 * 플러그인이 만드는 `Style/default.tokens.json`(없어도 된다)이 들어 있는 폴더)를 읽어 CSS 텍스트, TS 소스, 공개 토큰 목록 JSON을 돌려준다. 파일을 쓰지 않는다. 쓰는 일은 `build.ts`가 한다.
 */
export async function buildTokens(tokensDir: string): Promise<BuildResult> {
  // Style Dictionary에 넘기기 전에 검증 규칙을 검사한다. 위반이 있으면 모두 모아 TokenValidationError를 던진다.
  // 통과하면 com.figma.* 확장을 읽어 Style Dictionary가 읽는 DTCG로 바꾼다.
  const tokens = toStyleDictionaryTokens(
    parseFigmaTokens(await readTokenFiles(tokensDir)),
  );

  const primitive = await buildRoot({
    primitive: tokens.primitive,
    style: tokens.style,
    semantic: tokens.semantic.light,
  });
  const semantic = {
    light: await buildSemantic({ tokens, colorScheme: "light" }),
    dark: await buildSemantic({ tokens, colorScheme: "dark" }),
  };

  const css = [
    primitive.css,
    ...COLOR_SCHEMES.flatMap((colorScheme) => semantic[colorScheme].cssBlocks),
  ];
  return {
    css: css.join("\n").trimEnd() + "\n",
    ts: formatTsModule({
      // light와 dark의 Semantic 이름은 검증 규칙(semantic-names-match)으로 같으므로 참조는 light에서 가져온다
      tokens: [...semantic.light.tsReferences, ...primitive.tsReferences],
      values: {
        light: semantic.light.tsValues,
        dark: semantic.dark.tsValues,
      },
    }),
    // TS tokens와 같은 순서와 범위다. Semantic 이름은 light와 dark가 같으므로 light에서 가져온다
    json:
      JSON.stringify(
        [...semantic.light.publicTokens, ...primitive.publicTokens],
        null,
        2,
      ) + "\n",
  };
}

/**
 * 토큰 폴더 아래의 파일을 모두 읽는다. 키는 폴더 기준 경로를 `/`로 이은 것이다.
 * 어떤 파일이 있어야 하는지는 parseFigmaTokens가 검사한다. 폴더가 없으면 ENOENT로 실패한다.
 * `.`으로 시작하는 파일(macOS Finder가 만드는 `.DS_Store` 등)은 토큰이 아니므로 읽지 않는다.
 */
async function readTokenFiles(tokensDir: string): Promise<FigmaTokenFiles> {
  const entries = await readdir(tokensDir, {
    recursive: true,
    withFileTypes: true,
  });
  const paths = entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => join(entry.parentPath, entry.name));
  return Object.fromEntries(
    await Promise.all(
      paths.map(async (path) => [
        relative(tokensDir, path).split(sep).join("/"),
        await readFile(path, "utf8"),
      ]),
    ),
  );
}

/**
 * DTCG 그룹을 Style Dictionary의 입력 타입으로 좁힌다. 그룹의 값은 토큰이나 하위 그룹(객체), 또는 문자열 속성이다.
 * toStyleDictionaryTokens가 만든 그룹은 늘 이 모양이므로 실패하지 않는다. 타입을 좁히는 가드다
 */
function toDesignTokens(group: Record<string, unknown>): DesignTokens {
  if (!isDesignTokens(group)) {
    throw new Error("Style Dictionary에 넘길 토큰이 DTCG 그룹 모양이 아니다");
  }
  return group;
}

const isDesignTokens = (
  group: Record<string, unknown>,
): group is DesignTokens =>
  Object.values(group).every(
    (value) => typeof value === "string" || isObject(value),
  );
