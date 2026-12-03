# @gyeol-ui/icons

gyeol-ui의 Icon 컴포넌트(React) 패키지입니다.

> 🚧 Icon은 Figma 라이브러리 `Icons` 페이지에서 내보낸 것이고, 이름과 모양은 Figma에서 바뀔 수 있습니다.

## 설치

```sh
npm install @gyeol-ui/icons
```

peer는 `react >=18`입니다. ESM만 제공합니다.

## 사용법

```tsx
import { ChevronDownIcon } from "@gyeol-ui/icons";

<ChevronDownIcon />;
```

Icon 하나만 경로로 import해도 됩니다. 이름은 Figma 컴포넌트 이름(kebab-case) 그대로입니다.

```tsx
import { ChevronDownIcon } from "@gyeol-ui/icons/chevron-down";
```

이름은 Figma 컴포넌트 이름을 PascalCase로 바꾸고 `Icon`을 붙인 것입니다(`chevron-down` → `ChevronDownIcon`). `Icon` 접미어는 `Menu` 같은 컴포넌트 이름과 부딪치지 않게 하려는 것입니다.

### 크기

기본 크기는 `1em`이라 주변 글자 크기를 따릅니다. `size`로 정하거나 `className`으로 정합니다.

```tsx
<ChevronDownIcon size={16} />
<ChevronDownIcon size="1.5rem" />
<ChevronDownIcon className="size-4" />
```

stroke 두께는 크기와 함께 비율대로 바뀝니다. `strokeWidth` prop은 없습니다.

### 색

Icon은 단색이고 글자색(`currentColor`)을 따릅니다. `color` prop은 없습니다. 글자색이나 `className`으로 정합니다.

```tsx
<ChevronDownIcon className="text-fg-muted" />
```

### 접근성

| `label` | 붙는 속성 | 쓰는 곳 |
|---|---|---|
| 없음 | `aria-hidden="true"`, `focusable="false"` | 옆에 같은 뜻의 글자가 있는 장식용 Icon |
| 있음 | `role="img"`, `aria-label` | Icon만으로 뜻을 전하는 곳 |

```tsx
<button type="button">
  <ChevronDownIcon /> 더 보기
</button>

<CircleAlertIcon label="오류" />
```

### 그 밖의 속성

`className`, `style`, `onClick` 같은 나머지 SVG 속성과 `ref`는 루트 `<svg>`에 넘어갑니다.

### `createIcon`

Icon의 공통 동작(크기, 접근성, 속성과 ref 전달)은 모두 `createIcon` 하나에 있습니다. 패키지에 없는 Icon을 같은 동작으로 만들 때 씁니다. props 타입은 `IconProps`입니다.

```tsx
import { createIcon, type IconProps } from "@gyeol-ui/icons";

const StarIcon = createIcon({
  name: "StarIcon",
  attributes: { fill: "none", viewBox: "0 0 24 24" },
  children: [["path", { d: "M12 2 15 9h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z", stroke: "currentColor", strokeWidth: "2" }]],
});
```

`children`의 요소는 `[요소 이름, React 속성, 자식 요소]`입니다.

## 개발

Icon 원본은 [`svg/`](./svg/)의 SVG이고 Figma에서 내보낸 그대로 둡니다. 손으로 고치지 않고, Figma `Icons` 페이지에서 고친 뒤 Figma 내보내기 플러그인의 "아이콘 내보내기" 명령으로 동기화합니다([ADR-0001](../../docs/adr/0001-figma-as-source-of-truth.md)).

`pnpm build`는 아래 순서로 돕니다.

1. `scripts/build.ts`가 `@gyeol-ui/figma-export`의 `parseFigmaIcons`로 원본 SVG를 검증합니다. 위반이 있으면 실패합니다. 규칙은 [figma-export README](../figma-export/README.md)의 "아이콘 검사와 비교"에 있습니다.
2. SVGO 4로 정리하고 fill과 stroke의 색을 `currentColor`로 바꿉니다.
3. Icon마다 `src/generated/icons/<Icon 이름>.ts`를 만들고, 모두 내보내는 `src/generated/index.ts`를 만듭니다. 모듈은 정리한 SVG의 요소 목록을 `createIcon`에 넘기기만 합니다. `src/generated/`는 커밋하지 않습니다. SVGR을 쓰지 않는 이유는 [ADR-0009](../../docs/adr/0009-no-svgr-for-icons.md)에 있습니다.
4. tsdown이 unbundle로 빌드해 Icon 하나가 `dist/icons/<Icon 이름>.js` 파일 하나가 됩니다.

스토리가 `src/generated/`를 import하므로, turbo는 `typecheck`와 `lint`(타입 정보 사용)를 이 패키지의 `build`가 끝난 뒤에 돌립니다. 두 작업은 직접 생성하지 않습니다. 각자 생성하면 `build`와 동시에 같은 폴더를 지웠다 쓰기 때문입니다. 그래서 패키지 폴더에서 `pnpm typecheck`나 `pnpm lint`를 바로 돌리려면 먼저 `pnpm build`를 한 번 해야 합니다.

Storybook의 "Icons" 스토리(`src/IconGallery.stories.tsx`)가 모든 Icon을 이름과 함께 보여 줍니다. 스토리는 패키지 빌드에 들어가지 않습니다.

테스트는 [`fixtures/`](./fixtures/)의 SVG(Figma에서 뜬 것)를 빌드하고 생성된 컴포넌트를 렌더해 확인합니다.

## License

MIT. 일부 Icon은 [Lucide](https://lucide.dev)에서 옮겼고, Lucide의 ISC 고지와 Feather에서 온 Icon의 MIT 고지를 [`LICENSE`](./LICENSE)에 함께 둡니다.
