import { COLOR_SCHEMES, type ColorScheme } from "./figma-token-files.ts";
import {
  parseFigmaTokens,
  type FigmaTokenFiles,
} from "./parse-figma-tokens.ts";
import { flattenTokenGroup, joinTokenPath } from "./read-figma-export.ts";
import { toTokenValue, type TokenValue } from "./diff-figma-tokens.helper.ts";

export type { TokenValue } from "./diff-figma-tokens.helper.ts";

/**
 * 토큰 파일 하나에 해당하는 Figma collection과 mode. Primitive의 mode는 `default`, Semantic의 mode는 Color Scheme이다.
 * Style은 collection이 아니지만 파일(`Style/default.tokens.json`) 이름을 따라 같은 모양으로 적는다
 */
export type TokenCollectionMode =
  | { collection: "Primitive"; mode: "default" }
  | { collection: "Semantic"; mode: ColorScheme }
  | { collection: "Style"; mode: "default" };

/** 토큰 하나의 위치. collection, mode, 토큰 경로로 토큰을 구분한다 */
export type TokenLocation = TokenCollectionMode & {
  /** 토큰 경로를 `.`로 이은 것. 예: `color.gray.900` */
  path: string;
};

/** 추가되거나 삭제된 토큰. `value`는 추가된 토큰이면 새 값, 삭제된 토큰이면 지우기 전 값이다 */
export type TokenEntry = TokenLocation & { value: TokenValue };

/** 값이 바뀐 토큰 */
export type TokenChange = TokenLocation & {
  before: TokenValue;
  after: TokenValue;
};

/** 두 파일 묶음의 토큰 단위 차이 */
export interface FigmaTokenDiff {
  added: TokenEntry[];
  removed: TokenEntry[];
  changed: TokenChange[];
}

/**
 * Figma 기본 export 파일 묶음 두 개를 토큰 단위로 비교해 추가, 삭제, 값 변경을 돌려준다.
 * - 토큰은 collection, mode, 토큰 경로로 구분한다. 이름 변경은 삭제 하나와 추가 하나로 나온다
 * - 값은 의미로 비교한다({@link TokenValue}). `com.figma.variableId`나 32비트 float 오차만 다르면 변경이 아니다
 * - Text Style과 Effect Style은 필드마다의 참조 대상으로 비교한다. 한 필드라도 바뀌면 그 Style 토큰의 값 변경이다
 * - 결과는 파일 순서(Primitive, light, dark, Style), 파일 안에서는 토큰이 나오는 순서다. 추가는 `after`, 삭제와 값 변경은 `before`의 순서를 따른다
 * - 두 묶음 모두 {@link parseFigmaTokens}로 검사한다. 위반이 있으면 `TokenValidationError`를 던진다
 */
export function diffFigmaTokens({
  before,
  after,
}: {
  before: FigmaTokenFiles;
  after: FigmaTokenFiles;
}): FigmaTokenDiff {
  const beforeTokens = indexTokens(before);
  const afterTokens = indexTokens(after);
  const diff: FigmaTokenDiff = { added: [], removed: [], changed: [] };
  for (const [key, entry] of beforeTokens) {
    const next = afterTokens.get(key);
    if (next === undefined) {
      diff.removed.push(entry);
    } else if (!isSameTokenValue({ before: entry.value, after: next.value })) {
      const { value, ...location } = entry;
      diff.changed.push({ ...location, before: value, after: next.value });
    }
  }
  for (const [key, entry] of afterTokens) {
    if (!beforeTokens.has(key)) diff.added.push(entry);
  }
  return diff;
}

/** 파일 묶음을 검사하고 토큰을 위치 키(`collection/mode/path`) → 토큰으로 펼친다. Map은 넣은 순서를 지킨다 */
function indexTokens(files: FigmaTokenFiles): Map<string, TokenEntry> {
  const collections = parseFigmaTokens(files);
  const groups: (TokenCollectionMode & { group: Record<string, unknown> })[] = [
    {
      collection: "Primitive",
      mode: "default",
      group: collections.primitive,
    },
    ...COLOR_SCHEMES.map((colorScheme) => ({
      collection: "Semantic" as const,
      mode: colorScheme,
      group: collections.semantic[colorScheme],
    })),
    { collection: "Style", mode: "default", group: collections.style },
  ];
  return new Map(
    groups.flatMap(({ group, ...collectionMode }) =>
      flattenTokenGroup({ group, path: [], inheritedType: undefined }).map(
        (token) => {
          const entry: TokenEntry = {
            ...collectionMode,
            path: joinTokenPath(token),
            value: toTokenValue(token),
          };
          const key = `${entry.collection}/${entry.mode}/${entry.path}`;
          return [key, entry] as const;
        },
      ),
    ),
  );
}

/** 의미로 바꾼 두 값이 같은지. {@link toTokenValue}가 키 순서를 정해 만들므로 JSON 문자열로 비교한다 */
const isSameTokenValue = ({
  before,
  after,
}: {
  before: TokenValue;
  after: TokenValue;
}): boolean => JSON.stringify(before) === JSON.stringify(after);
