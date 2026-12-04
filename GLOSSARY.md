# gyeol-ui

웹 제품을 하나의 디자인 언어로 묶기 위한 오픈소스 디자인 시스템이다. Figma에서 정의한 디자인 언어를 코드와 일치시키는 것이 핵심이다.

## 토큰

**Color Scheme**:
명암 축(light/dark). 같은 용도의 색이 Color Scheme마다 다른 값을 가진다.
_Avoid_: Mode, Theme, Dark theme, Light theme

**Design Token**:
디자인 결정 하나에 붙인 이름과 그 값의 쌍.
_Avoid_: Variable, Style

**Primitive Token**:
의미 없이 원재료만 담은 Token (예: `color.gray.900`, `spacing.4`). 이름에 용도나 브랜드 같은 의미를 담지 않는다. 색은 컴포넌트가 직접 참조하지 않고 Semantic Token을 거친다. 간격, 모서리, 모션처럼 Color Scheme과 무관한 범주는 컴포넌트가 직접 참조한다.
_Avoid_: Global token, Base token, Palette token

**Semantic Token**:
컴포넌트가 참조하는, 용도에 이름을 붙인 색 Token (예: `bg-surface`). Color Scheme마다 다른 Primitive Token이나 다른 Semantic Token을 가리킨다.
_Avoid_: Alias token, Decision token

**Role**:
Semantic Token 이름의 첫 조각으로, 색이 칠해지는 자리(배경, 글자, 테두리 등)를 나타낸다 (예: `bg-surface`의 `bg`).
_Avoid_: 접두어, Prefix

**Composed Color**:
다른 색 Token을 가리키면서 투명도를 따로 건 색 Token (예: `bg-surface`를 90% 불투명도로 가리키는 `alpha.90`). 이름은 Figma의 composed color에서 왔다.
_Avoid_: alias + 투명도

**Component Token**:
특정 컴포넌트의 특정 부위에 한정된 Token (예: 기본 버튼의 배경). Semantic Token을 가리킨다.

**Text Style**:
글꼴, 크기, 굵기, 줄 높이, 자간을 묶은 타이포그래피 Token (예: `body/md`). 이름은 Figma의 Text Style에서 왔고, 필드마다 Primitive Token을 가리킨다.
_Avoid_: Typography token, 글자 스타일

**Effect Style**:
offset, blur, spread, 색을 묶은 그림자 Token (예: `raised`). 이름은 Figma의 Effect Style에서 왔고, 색 필드는 Semantic Token을 가리킨다.
_Avoid_: Shadow token, Elevation

**공개 토큰 목록**:
공개 API인 Design Token(Semantic Token 전부와 간격, 모서리 같은 색 아닌 Primitive Token)을 나열한 목록. 토큰 패키지 밖에서는 이 목록으로만 어떤 Token이 있는지 안다.
_Avoid_: Token manifest, 토큰 인덱스

**Tailwind 테마**:
Design Token을 Tailwind 유틸리티 클래스로 쓸 수 있게 하는 설정 묶음. 이름은 Tailwind의 `@theme`에서 왔고, 브랜드별 토큰 세트(gyeol-ui가 지원하지 않는 Theme)와 무관하다.
_Avoid_: Theme

## 동기화

**Source of Truth**:
디자인 언어의 원본이 있는 곳. 이 프로젝트에서는 Figma다.

**Drift**:
Figma의 디자인 언어와 코드가 서로 어긋난 상태.

**Code Connect template**:
Figma 컴포넌트 하나를 Dev Mode에서 보일 gyeol-ui 코드 예시로 바꾸는 규칙. Figma 컴포넌트 하나에 하나씩 짝을 이룬다. 다른 template(이슈 template, 문자열 template)과 헷갈리지 않게 줄이지 않고 부른다.
_Avoid_: template, Code Connect 파일, 매핑

## 컴포넌트 API

**Part**:
Compound Component를 이루는 조각 하나 (예: `Select.Trigger`). Part 하나는 자기 요소를 많아야 하나 그리고, 그 요소 안에는 Icon, 스피너, 내용을 감싸는 요소처럼 Part가 직접 그리는 내용을 넣을 수 있다. `Dialog.Root`처럼 상태만 담고 요소를 그리지 않는 Part도 있다.
_Avoid_: Subcomponent, Slot

**Compound Component**:
여러 Part를 조합해 쓰는 컴포넌트 (예: `Select.Root`, `Select.Trigger`, `Select.Popup`).

**State Attribute**:
Part가 그린 요소에 붙어 그 Part의 현재 상태나 배치를 스타일 쪽에 드러내는 `data-*` 속성 (예: `data-open`, `data-orientation="horizontal"`). 컴포넌트가 내보내는 것만 가리키고, 사용자가 넣는 `data-*`(예: `<html>`의 `data-color-scheme`)는 State Attribute가 아니다.
_Avoid_: data attribute, `data-state`, 상태 속성

## 아이콘

**Icon**:
의미를 그림 하나로 나타내는 디자인 요소. Figma 라이브러리의 Icon 컴포넌트 하나가 원본이고, React 컴포넌트 하나가 그 짝이다. 둘을 구분할 때는 "Icon 컴포넌트(Figma)"와 "Icon 컴포넌트(React)"로 부른다.
_Avoid_: Glyph, Symbol, Pictogram
