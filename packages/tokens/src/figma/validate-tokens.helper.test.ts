// 헬퍼의 입력과 출력을 보여 주는 문서용 테스트다. 기대값은 손으로 쓴 결과 그대로다.
// 빌드가 실제로 규칙을 어긴 토큰 폴더에서 실패하는지는 build-tokens.test.ts가 확인한다.
import { describe, expect, it } from "vitest";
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
} from "./validate-tokens.helper.ts";
import {
  toComposedColor,
  toCrossAlias,
  toToken,
} from "./__test__/figma-token.ts";

const WHITE = { colorSpace: "srgb", components: [1, 1, 1] };

// token-files
describe(checkTokenFiles.name, () => {
  it("빠진 파일을 먼저, 더 있는 파일을 그 뒤에 알린다", () => {
    // given, when
    const violations = checkTokenFiles({
      files: ["Primitive/default.tokens.json", "Semantic/hc.tokens.json"],
      expected: ["Primitive/default.tokens.json", "Semantic/light.tokens.json"],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "",
        rule: "token-files",
        detail: "파일이 없다",
      },
      {
        file: "Semantic/hc.tokens.json",
        path: "",
        rule: "token-files",
        detail:
          "토큰 폴더에는 Primitive/default.tokens.json, Semantic/light.tokens.json만 둔다",
      },
    ]);
  });
});

// primitive-real-value
describe(checkPrimitiveRealValue.name, () => {
  it("같은 collection 안의 alias, collection을 넘는 alias, Composed Color를 알리고, 색 값 자체의 alpha는 통과시킨다", () => {
    // given, when
    const violations = checkPrimitiveRealValue({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "color.ink", value: "{color.black}" }),
        toToken({
          path: "color.paper",
          value: WHITE,
          extensions: toCrossAlias("bg-surface").$extensions,
        }),
        toToken({
          path: "color.shade",
          value: { ...WHITE, alpha: 0.5 },
          extensions: toComposedColor({
            targetVariableName: "color/white",
            opacity: 50,
          }).$extensions,
        }),
        toToken({ path: "color.overlay", value: { ...WHITE, alpha: 0.5 } }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "color.ink",
        rule: "primitive-real-value",
        detail: "Primitive는 실제 값만 둔다. alias(color.black)를 쓸 수 없다",
      },
      {
        file: "Primitive/default.tokens.json",
        path: "color.paper",
        rule: "primitive-real-value",
        detail: "Primitive는 실제 값만 둔다. alias(bg-surface)를 쓸 수 없다",
      },
      {
        file: "Primitive/default.tokens.json",
        path: "color.shade",
        rule: "primitive-real-value",
        detail: "Primitive는 실제 값만 둔다. Composed Color를 쓸 수 없다",
      },
    ]);
  });
});

// semantic-alias
describe(checkSemanticAlias.name, () => {
  it("alias도 Composed Color도 아닌 값과, 투명도 자리에 변수를 건 Composed Color를 알린다", () => {
    // given, when
    const violations = checkSemanticAlias({
      file: "Semantic/light.tokens.json",
      tokens: [
        toToken({
          path: "bg-surface",
          value: WHITE,
          extensions: toCrossAlias("color/white").$extensions,
        }),
        toToken({ path: "ring-offset", value: "{bg-surface}" }),
        toToken({
          path: "alpha.90",
          value: { ...WHITE, alpha: 0.9 },
          extensions: toComposedColor({
            targetVariableName: "bg-surface",
            opacity: 90,
          }).$extensions,
        }),
        toToken({ path: "fg-default", value: WHITE }),
        toToken({
          path: "bg-scrim",
          value: { ...WHITE, alpha: 0.5 },
          extensions: {
            "com.figma.composedColor": {
              colorArg: {
                type: "alias",
                alias: { targetVariableName: "color/white" },
              },
              opacityArg: {
                type: "alias",
                alias: { targetVariableName: "opacity/50" },
              },
            },
          },
        }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "fg-default",
        rule: "semantic-alias",
        detail:
          "Semantic은 Primitive나 다른 Semantic을 가리키는 alias나 Composed Color여야 한다",
      },
      {
        file: "Semantic/light.tokens.json",
        path: "bg-scrim",
        rule: "semantic-alias",
        detail:
          "Composed Color는 색 자리에 alias를, 투명도 자리에 숫자를 둔다. 투명도 자리의 변수는 지원하지 않는다",
      },
    ]);
  });
});

// semantic-color
describe(checkSemanticColor.name, () => {
  it("$type이 color가 아니거나 없는 토큰을 알린다", () => {
    // given, when
    const violations = checkSemanticColor({
      file: "Semantic/light.tokens.json",
      tokens: [
        toToken({ path: "bg-surface", value: "{color.white}" }),
        toToken({ path: "gap", value: "{spacing.4}", type: "number" }),
        // toToken은 type을 생략하면 color로 채우므로 직접 쓴다
        {
          path: ["ring"],
          type: undefined,
          value: "{color.white}",
          extensions: undefined,
        },
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "gap",
        rule: "semantic-color",
        detail: 'Semantic의 $type은 color여야 한다. 지금은 "number"이다',
      },
      {
        file: "Semantic/light.tokens.json",
        path: "ring",
        rule: "semantic-color",
        detail: "Semantic의 $type은 color여야 한다. 지금은 없음이다",
      },
    ]);
  });
});

// semantic-role
describe(checkSemanticRole.name, () => {
  it("이름이 Role이거나 Role-로 시작하지 않는 토큰을 알리고, alpha 그룹은 통과시킨다", () => {
    // given, when
    const violations = checkSemanticRole({
      file: "Semantic/light.tokens.json",
      tokens: [
        toToken({ path: "bg-surface", value: "{color.white}" }),
        toToken({ path: "fg-on-accent", value: "{color.white}" }),
        toToken({ path: "border-default", value: "{color.white}" }),
        toToken({ path: "ring-offset", value: "{bg-surface}" }),
        toToken({ path: "alpha.90", value: "{bg-surface}" }),
        toToken({ path: "brand-primary", value: "{color.white}" }),
        toToken({ path: "background", value: "{color.white}" }),
        toToken({ path: "ring", value: "{color.white}" }),
        toToken({ path: "alpha-90", value: "{bg-surface}" }),
      ],
    });

    // then
    const detail =
      "Semantic 이름의 첫 조각은 Role(bg, fg, border, ring-offset)이어야 한다. alpha 그룹만 예외다";
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "brand-primary",
        rule: "semantic-role",
        detail,
      },
      {
        file: "Semantic/light.tokens.json",
        path: "background",
        rule: "semantic-role",
        detail,
      },
      {
        file: "Semantic/light.tokens.json",
        path: "ring",
        rule: "semantic-role",
        detail,
      },
      {
        file: "Semantic/light.tokens.json",
        path: "alpha-90",
        rule: "semantic-role",
        detail,
      },
    ]);
  });
});

// semantic-names-match
describe(checkSemanticNamesMatch.name, () => {
  it("다른 Color Scheme 파일에만 있는 토큰을 빠진 쪽 파일의 위반으로 알린다", () => {
    // given, when
    const violations = checkSemanticNamesMatch({
      light: {
        file: "Semantic/light.tokens.json",
        tokens: [
          toToken({ path: "bg-surface", value: "{color.white}" }),
          toToken({ path: "fg-default", value: "{color.black}" }),
        ],
      },
      dark: {
        file: "Semantic/dark.tokens.json",
        tokens: [toToken({ path: "bg-surface", value: "{color.black}" })],
      },
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/dark.tokens.json",
        path: "fg-default",
        rule: "semantic-names-match",
        detail: "Semantic/light.tokens.json에 있는 Semantic이 이 파일에 없다",
      },
    ]);
  });
});

// path-structure
describe(checkPathStructure.name, () => {
  it("단계 수가 minDepth–maxDepth 밖인 경로를 알린다", () => {
    // given, when: Semantic은 (그룹)/이름, 1–2단계
    const violations = checkPathStructure({
      tokenFile: {
        file: "Semantic/light.tokens.json",
        tokens: [
          toToken({ path: "bg-surface", value: "{color.white}" }),
          toToken({ path: "alpha.90", value: "{color.white}" }),
          toToken({ path: "alpha.surface.90", value: "{color.white}" }),
        ],
      },
      minDepth: 1,
      maxDepth: 2,
      shape: "(그룹)/이름",
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "alpha.surface.90",
        rule: "path-structure",
        detail: "경로는 (그룹)/이름(1–2단계)여야 한다. 지금은 3단계다",
      },
    ]);
  });
});

// kebab-case
describe(checkKebabCase.name, () => {
  it("kebab-case가 아닌 이름 칸을 모두 적어 알린다", () => {
    // given, when
    const violations = checkKebabCase({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "color.gray.900", value: WHITE }),
        toToken({ path: "Color.dark_gray", value: WHITE }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "Color.dark_gray",
        rule: "kebab-case",
        detail:
          "경로의 이름 칸은 kebab-case(소문자, 숫자, -)여야 한다: Color, dark_gray",
      },
    ]);
  });
});

// color-srgb, number-category
describe(checkValueFormat.name, () => {
  it("srgb 색 객체가 아닌 색과 spacing, radius 밖의 number를 알리고, 참조는 건너뛴다", () => {
    // given, when
    const violations = checkValueFormat({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "color.white", value: WHITE }),
        toToken({ path: "color.green", value: "#00ff00" }),
        toToken({ path: "color.ink", value: "{color.black}" }),
        toToken({ path: "spacing.4", value: 16, type: "number" }),
        toToken({ path: "radius.md", value: 6, type: "number" }),
        toToken({ path: "opacity.50", value: 50, type: "number" }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Primitive/default.tokens.json",
        path: "color.green",
        rule: "color-srgb",
        detail:
          '색은 srgb 색 객체({ "colorSpace": "srgb", "components": [r, g, b] })여야 한다. 지금은 "#00ff00"이다',
      },
      {
        file: "Primitive/default.tokens.json",
        path: "opacity.50",
        rule: "number-category",
        detail: "number는 범주가 spacing, radius일 때만 쓸 수 있다",
      },
    ]);
  });
});

// reference-exists
describe(checkReferenceExists.name, () => {
  it("alias와 Composed Color의 대상 중 targets에 없는 것을 알린다", () => {
    // given, when
    const violations = checkReferenceExists({
      tokenFile: {
        file: "Semantic/light.tokens.json",
        tokens: [
          toToken({
            path: "bg-surface",
            value: WHITE,
            extensions: toCrossAlias("color/white").$extensions,
          }),
          toToken({
            path: "fg-default",
            value: WHITE,
            extensions: toCrossAlias("color/gray/500").$extensions,
          }),
          toToken({ path: "ring-offset", value: "{bg-missing}" }),
          toToken({
            path: "alpha.90",
            value: { ...WHITE, alpha: 0.9 },
            extensions: toComposedColor({
              targetVariableName: "bg-missing",
              opacity: 90,
            }).$extensions,
          }),
        ],
      },
      targets: new Set([
        "color.white",
        "bg-surface",
        "fg-default",
        "ring-offset",
        "alpha.90",
      ]),
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "fg-default",
        rule: "reference-exists",
        detail: "참조 대상 토큰이 없다: color.gray.500",
      },
      {
        file: "Semantic/light.tokens.json",
        path: "ring-offset",
        rule: "reference-exists",
        detail: "참조 대상 토큰이 없다: bg-missing",
      },
      {
        file: "Semantic/light.tokens.json",
        path: "alpha.90",
        rule: "reference-exists",
        detail: "참조 대상 토큰이 없다: bg-missing",
      },
    ]);
  });
});

// reference-no-cycle
describe(checkReferenceNoCycle.name, () => {
  it("순환을 순환에 든 토큰 중 파일에서 가장 앞의 토큰에서 알린다", () => {
    // given, when: c → b → a → b. 순환은 a → b → a이고 a가 b보다 앞에 있다
    const violations = checkReferenceNoCycle({
      file: "Semantic/light.tokens.json",
      tokens: [
        toToken({ path: "a", value: "{b}" }),
        toToken({ path: "b", value: "{a}" }),
        toToken({ path: "c", value: "{b}" }),
        toToken({ path: "d", value: "{color.white}" }),
      ],
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "a",
        rule: "reference-no-cycle",
        detail: "참조가 순환한다: a → b → a",
      },
    ]);
  });
});

// css-name-unique
describe(indexCssNames.name, () => {
  it("CSS 변수 이름(접두사 제외)을 그 토큰의 위치로 잇는다", () => {
    // given, when
    const names = indexCssNames({
      file: "Primitive/default.tokens.json",
      tokens: [
        toToken({ path: "color.white", value: WHITE }),
        toToken({ path: "color.gray.900", value: WHITE }),
      ],
    });

    // then
    expect(names).toEqual(
      new Map([
        ["color-white", "Primitive/default.tokens.json color.white"],
        ["color-gray-900", "Primitive/default.tokens.json color.gray.900"],
      ]),
    );
  });
});

describe(checkCssNameUnique.name, () => {
  it("taken이나 같은 파일의 앞 토큰과 CSS 변수 이름이 겹치면 뒤의 토큰을 알린다", () => {
    // given, when
    const violations = checkCssNameUnique({
      tokenFile: {
        file: "Semantic/light.tokens.json",
        tokens: [
          toToken({ path: "alpha.90", value: "{color.white}" }),
          toToken({ path: "alpha-90", value: "{color.white}" }),
          toToken({ path: "color-white", value: "{color.white}" }),
        ],
      },
      taken: new Map([
        ["color-white", "Primitive/default.tokens.json color.white"],
      ]),
    });

    // then
    expect(violations).toEqual([
      {
        file: "Semantic/light.tokens.json",
        path: "alpha-90",
        rule: "css-name-unique",
        detail:
          "CSS 변수 이름 --gyeol-alpha-90이 Semantic/light.tokens.json alpha.90와 겹친다",
      },
      {
        file: "Semantic/light.tokens.json",
        path: "color-white",
        rule: "css-name-unique",
        detail:
          "CSS 변수 이름 --gyeol-color-white이 Primitive/default.tokens.json color.white와 겹친다",
      },
    ]);
  });
});
