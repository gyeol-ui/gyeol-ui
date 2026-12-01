# 조사: Figma component property와 Code Connect

- 티켓: [#133](https://github.com/gyeol-ui/gyeol-ui/issues/133) (지도 [#130](https://github.com/gyeol-ui/gyeol-ui/issues/130))
- 조사일: 2026-12-01. 모든 출처는 이날 읽었다.
- 범위: 사실만 적는다. 추천은 하지 않는다. Figma 파일은 건드리지 않았다.
- 표시: **[미확인]**은 1차 출처에서 확인하지 못한 내용이다.

## 1. Figma component property

### 1.1 종류

Figma 도움말 문서는 property 종류를 다섯 개로 적는다([Explore component properties](https://help.figma.com/hc/en-us/articles/5579474826519-Explore-component-properties), 플랜 "All plans").

| 종류 | API 값 | 하는 일 |
| --- | --- | --- |
| Variant | `VARIANT` | state, size, color 같은 변형. component set에만 있다 |
| Boolean | `BOOLEAN` | 레이어를 보이거나 숨긴다. "Currently, boolean properties only support layer visibility." |
| Text | `TEXT` | 바꿀 수 있는 텍스트 내용 |
| Instance swap | `INSTANCE_SWAP` | 바꿔 넣을 수 있는 중첩 instance. 고를 수 있는 컴포넌트 목록(preferred instances)을 둘 수 있다 |
| Slot | `SLOT` | 내용을 넣고 배치하는 영역. Plugin API에는 2026-06-10 업데이트(Slots GA)로 들어왔다([Plugin API update 2026-06-10](https://developers.figma.com/docs/plugins/updates/2026/06/10/update/)) |

- "Variant properties are specific to variants and component sets, and can't be created or applied to main components."(도움말)
- "Variant properties always sit above other property types in the right sidebar."(도움말)

### 1.2 이름과 값의 제약

- Variant 레이어 이름은 `Property=Value, Property2=Value2` 꼴이다. variant 하나는 값 조합이 유일해야 하고, 같은 조합이 있으면 conflict로 표시된다([Create and use variants](https://help.figma.com/hc/en-us/articles/360056440594-Create-and-use-variants)). 같은 문서는 컴포넌트를 variant로 합칠 때 `/`가 property 단계를 나눈다고 적는다("Each `/` in a component's name will create another level of hierarchy.").
- 이 문서에는 property 이름과 variant 값에 쓸 수 없는 문자(`=`, `,` 등), 대소문자 구분, 길이 제한, property 개수 제한이 나오지 않는다. "You can add as many properties and values as you need."라고만 적는다.
- **[미확인]** 금지 문자 규칙은 공식 문서에서 찾지 못했다. 커뮤니티 포럼에는 아래 같은 보고가 있다(1차 출처 아님).
  - variant 값에 `,`를 넣으면 그 variant의 property 값이 모두 사라진다는 버그 보고([forum 2005](https://forum.figma.com/report-a-problem-6/component-variants-don-t-support-special-characters-2005), [forum 33180](https://forum.figma.com/ask-the-community-7/setproperties-not-accepting-characters-33180)).
  - 레이어 이름이 `Prop=Value` 꼴이 아니면 "invalid name"이 뜬다는 보고([forum 56224](https://forum.figma.com/report-a-problem-6/variant-properties-state-default-color-blue-rejected-as-invalid-when-renaming-layer-56224)).
  - 괄호나 `/`가 들어간 값에서 `setProperties`가 "Unable to find a variant"로 실패한다는 보고와 문제없다는 답이 함께 있다([forum 33180](https://forum.figma.com/ask-the-community-7/setproperties-not-accepting-characters-33180)).
- 대소문자: Code Connect 문서는 `figma.enum`의 key가 Figma 값과 정확히 같아야 하고 정규화하지 않는다고 적는다(2.2절). Figma 자체가 property 이름의 대소문자를 구분하는지는 **[미확인]**.

### 1.3 Plugin API로 읽기

출처: [ComponentNode](https://developers.figma.com/docs/plugins/api/ComponentNode), [componentPropertyDefinitions](https://developers.figma.com/docs/plugins/api/properties/ComponentPropertiesMixin-componentpropertydefinitions/), [ComponentPropertyDefinitions 타입](https://developers.figma.com/docs/plugins/api/ComponentPropertyDefinitions), [Working with component properties](https://developers.figma.com/docs/plugins/working-with-component-properties/).

- `componentPropertyDefinitions`(읽기 전용)는 `ComponentNode`와 `ComponentSetNode`에 있다. "Component property definitions live on ComponentNode and ComponentSetNode objects."
- 타입은 property 이름을 key로 하는 객체다.

  ```ts
  type ComponentPropertyDefinitions = {
    [propertyName: string]: {
      type: ComponentPropertyType
      defaultValue: string | boolean
      variantOptions?: string[]
      preferredValues?: InstanceSwapPreferredValue[]
      description?: string
      slotSettings?: SlotSettings
      readonly boundVariables?: { [field in VariableBindableComponentPropertyDefinitionField]?: VariableAlias }
    }
  }
  ```

- property 이름의 접미사: "'BOOLEAN', 'TEXT', and 'INSTANCE_SWAP' properties will have their names suffixed by a unique identifier starting with '#'" (예: `IconVisible#4:1`). VARIANT는 이름 그대로다(예: `Size`). "The entire property name should be used for all Component property-related API methods and properties." 문서 예시에서는 SLOT도 이 접미사 규칙을 따르는지 따로 적지 않는다(**[미확인]**).
- "Note that renaming a property changes its property id. Subsequent property edits must use the new id."
- 하위 레이어는 `componentPropertyReferences`로 정의를 가리킨다. 단, "variants in a component set do not refer to variant properties through componentPropertyReferences. Instead, variant names control variant property values."
- variant 하나(`ComponentNode`)의 `variantProperties`는 그 variant의 property와 값이다. instance에서는 deprecated이고 `componentProperties`를 쓴다.
- instance는 `componentProperties`로 읽고 `setProperties`로 바꾼다. "setProperties does not work for slot properties."
- 쓰기 API: `addComponentProperty(name, type, defaultValue, options?)`는 BOOLEAN/TEXT/INSTANCE_SWAP/VARIANT/SLOT을 받고 접미사가 붙은 이름을 돌려준다. `deleteComponentProperty`는 VARIANT를 지원하지 않는다(BOOLEAN/TEXT/INSTANCE_SWAP/SLOT만). `editComponentProperty`의 `defaultValue`는 VARIANT와 SLOT에 쓸 수 없다.
- variant 하나(component set 안의 `ComponentNode`)에서 `componentPropertyDefinitions`를 읽을 때 오류가 나는지는 문서에 없다(**[미확인]**).
- 플랜: Plugin API 문서에는 이 기능의 플랜 제한이 적혀 있지 않다. 이 저장소는 이미 Professional에서 개발 플러그인으로 Variables와 컴포넌트를 읽고 있다(`docs/architecture.md` "Figma").

### 1.4 REST API로 읽기

출처: [File node types](https://developers.figma.com/docs/rest-api/file-node-types/), [Property types](https://developers.figma.com/docs/rest-api/file-property-types/), [Component endpoints](https://developers.figma.com/docs/rest-api/component-endpoints/), [Rate limits](https://developers.figma.com/docs/rest-api/rate-limits/).

- `GET /v1/files/:key`(또는 `/nodes`)의 노드에 들어 있다.
  - `COMPONENT`, `COMPONENT_SET`: `componentPropertyDefinitions` — "A mapping of name to ComponentPropertyDefinition for every component property on this component (set)."
  - `INSTANCE`: `componentProperties` — "A mapping of name to ComponentProperty for all component properties on this instance."
- `ComponentPropertyDefinition`: `type`, `defaultValue`, `variantOptions?`("Only exists on VARIANT properties"), `preferredValues?`("Only exists on INSTANCE_SWAP and SLOT properties").
- `ComponentPropertyType`: `BOOLEAN`, `INSTANCE_SWAP`, `TEXT`, `VARIANT`, `SLOT`.
- REST 문서에는 `#` 접미사 설명이 없다. REST 응답의 key에도 접미사가 붙는지는 문서로 확인하지 못했다(**[미확인]**).
- 라이브러리 메타데이터 endpoint(`GET /v1/files/:file_key/components`, `/component_sets` 등, Tier 3)는 key, name, description, containing_frame 등만 주고 property 정의는 주지 않는다.
- 플랜과 한도: REST 문서에는 이 필드의 플랜 제한이 없다(Variables REST API가 Enterprise 전용인 것과 다르다). 한도는 2025-11-17부터 바뀐 표를 따른다. `GET file`과 `GET file nodes`는 Tier 1이고, Professional의 Dev/Full seat는 분당 15번, View/Collab seat는 "Up to 20/month"다.

## 2. Code Connect

### 2.1 두 가지 방식과 현재 상태

- 최신 릴리스: `@figma/code-connect` v2.1.1(2026-11-23, [GitHub releases](https://github.com/figma/code-connect/releases)).
- 프레임워크별 parser 방식(`.figma.tsx`의 `figma.connect()`)은 legacy다. "As of August 17th, 2026, we are no longer updating or actively maintaining the legacy parsers."([Templates migration guide](https://developers.figma.com/docs/code-connect/templates-migration-guide/)). CLI에 parser 파일을 template 파일로 바꾸는 migrate 명령이 있다.
- 지금 유지되는 방식은 프레임워크와 무관한 template 파일(`.figma.ts`/`.figma.js`)이다([Writing template files](https://developers.figma.com/docs/code-connect/template-files/), [Template API](https://developers.figma.com/docs/code-connect/template-api/)).
- Code Connect UI(Figma 안에서 경로와 컴포넌트 이름만 연결)는 "doesn't yet support property mapping or dynamic examples."([Comparing Code Connect UI and CLI](https://developers.figma.com/docs/code-connect/comparing-cc/)). property 매핑은 CLI에서만 된다.

### 2.2 legacy React parser의 매핑 helper

출처: [Legacy React guide](https://developers.figma.com/docs/code-connect/react/) ("Framework-specific parsers will no longer receive updates or support.").

| helper | Figma 쪽 | 동작 |
| --- | --- | --- |
| `figma.string` | text property | 문자열 prop |
| `figma.boolean` | boolean property, 또는 true/false로 볼 수 있는 variant | 매핑 객체로 다른 값을 줄 수 있고, `undefined`면 prop을 뺀다 |
| `figma.enum` | variant | key가 Figma 값과 정확히 같아야 한다(정규화 없음) |
| `figma.instance` | instance swap property | "The return value of `figma.instance` is a JSX component." 중첩 컴포넌트도 따로 connect해야 한다 |
| `figma.children` | 중첩 instance의 **레이어 이름** | prop 이름이 아니라 레이어 이름으로 찾는다. 이름 하나, 배열, wildcard를 받는다. "Wildcards cannot be used with the array argument." |
| `figma.nestedProps` | 중첩 instance 하나의 property | "will always select a **single** instance, and cannot be used to map multiple children." |
| `figma.textContent` | 자식 텍스트 레이어(이름으로) | 텍스트 내용 |
| `figma.className` | 여러 값 | 문자열을 이어 붙인다 |
| `figma.slot` | slot property | `.connectedInstances`로 slot 안의 connect된 instance를 렌더링 |

- `variant` 옵션으로 Figma 컴포넌트 하나를 variant 값에 따라 코드 컴포넌트 여러 개에 연결할 수 있다(문서 예: PrimaryButton, SecondaryButton, DangerButton).
- "Code Connect files are not executed." 조건식은 계산되지 않고 그대로 출력되며, `figma.connect` 호출을 반복문으로 만들 수 없다.

### 2.3 template API

출처: [Template API](https://developers.figma.com/docs/code-connect/template-api/).

- property 읽기: `getString(name)`, `getBoolean(name, options?)`, `getEnum(name, options)`, `getInstanceSwap(name)`, `getSlot(name)`, `getPropertyValue(name)`.
- 레이어 찾기: `findInstance(layerName)`, `findConnectedInstance(codeConnectId)`, `findConnectedInstances(fn)`, `findText(layerName)`, `findLayers(fn)`. 옵션 `{ path?, traverseInstances? }`.
- 중첩 렌더링: 찾은 instance에서 `executeTemplate().example`을 불러 그 instance의 Code Connect 결과를 `figma.code` 안에 끼워 넣는다. `figma.helpers.react.renderProp(name, value)`가 React prop 꼴로 바꿔 준다.
- 내보내는 값: `export default { example: figma.code\`...\`, id, metadata?: { nestable?, props? } }`.
- 이름 비교가 정확히 일치·대소문자 구분인지는 문서에 없다(**[미확인]**).

### 2.4 Compound Component 표현

- 두 방식 모두 예시 코드는 문자열(JSX 텍스트)로 출력되므로 `<Tabs.Root><Tabs.List>…` 같은 임의의 JSX를 예시에 쓸 수 있다. 이 점은 "files are not executed"와 `figma.code` tagged template 설명에서 따라 나오는 해석이고, 문서에 Compound Component 예시는 없다(**[미확인]**: 문서에 명시 없음).
- 공식 문서가 보여 주는 중첩 표현은 (a) 부모가 `figma.children`/`findInstance`로 자식 instance를 레이어 이름으로 찾고, (b) 자식 Figma 컴포넌트를 따로 connect해 두면 그 결과가 부모 예시에 들어가는 방식이다. 같은 종류의 자식 여러 개(`<Select>${options}</Select>`)와 slot의 자식(`<ActionBar>${actions}</ActionBar>`) 예시가 있다([Writing template files](https://developers.figma.com/docs/code-connect/template-files/)).
- 그래서 Part 하나하나를 Figma 컴포넌트로 따로 만들어 connect하면 부모 예시 안에 Part가 조립되어 나오고, Part가 Figma에 없으면 부모 예시 안에 고정 JSX로 써야 한다. (문서의 동작에서 따라 나오는 정리이고, 실제로 시험하지는 않았다.)

### 2.5 플랜 제약

출처: [Figma 도움말 Code Connect](https://help.figma.com/hc/en-us/articles/23920389749655-Code-Connect), [Configuring your project](https://developers.figma.com/docs/code-connect/api/config-file/).

- 대상 플랜: "Professional, Education, Organization, Government, and Enterprise plans". "Requires a Full or Dev seat."
  - 참고: GitHub `figma/code-connect` README는 아직 "Code Connect is available on Organization and Enterprise plans"라고 적고 있다. 도움말 문서와 다르다.
- "Professional plans can have one active library and one active framework."
  - 처음 Code Connect를 publish할 때(UI든 CLI든) 그 library와 framework가 active가 된다.
  - 다른 library/framework의 연결은 지워지지 않고 Dev Mode와 Code Connect UI에 **Deactivated** 표시가 붙으며, Figma MCP 서버가 돌려주지 않는다.
  - team admin이 Admin > Settings > Resources > Code Connect에서 active를 바꾼다.
  - Organization/Enterprise에서 Professional로 내려오면 연결이 가장 많은 library와 framework가 active가 된다.
- "framework"의 뜻: config 문서는 Professional은 active framework가 하나이고 Organization/Enterprise는 여러 개라고 적고, 여러 framework를 쓰려면 "one config file per framework, with a unique `label`"을 두라고 한다. `label`은 Figma에 보이는 snippet 이름이고 기본값은 프로젝트 종류(예: `React`)다. 그래서 framework는 `label` 단위로 보인다. 다만 도움말 문서는 "framework"를 정의하지 않는다(**[미확인]**: label과 framework가 같은 단위라는 명시 없음).
- "library"의 뜻: 도움말 문서는 정의하지 않는다. Figma 라이브러리 파일 하나를 뜻하는지, 코드 저장소(code library)를 뜻하는지 확인하지 못했다(**[미확인]**). 비교 문서는 Code Connect UI가 "currently limited to one code library"라고 적는다.

## 3. 공개 디자인 시스템의 이름 규칙

| 시스템 | 출처 | Figma property와 코드 prop의 관계 |
| --- | --- | --- |
| GitHub Primer | [Contributing to Figma](https://primer.style/product/contribute/contributing-to-figma) (날짜 표시 없음) | 맞춘다고 명시한다. 아래 인용 |
| GitLab Pajamas | [Working with components](https://design.gitlab.com/get-started/uik-components) (2026-07-13 갱신) | Figma 안의 이름 규칙만 있고 코드 prop과의 관계는 적지 않는다 |
| CMS Design System | [Figma Code Connect](https://design.cms.gov/using-ai/figma-code-connect/) (v18.2.0) | "Figma properties don't always map 1:1 to code." 디자인 도구 전용 property는 "Code Connect omits these intentionally." 이름 규칙은 없다 |
| Shopify Polaris | [Contributing to Polaris React](https://polaris.shopify.com/contributing/components) | 코드 변경이 Figma UI Kit에 영향을 준다고만 적는다. 이름 규칙은 찾지 못했다(**[미확인]**) |
| Atlassian | — | atlassian.design에서 해당 문서를 찾지 못했다(**[미확인]**) |

Primer 원문:

- "The name of a component and it's properties should reflected what is present in code whenever possible."
- "Component names use PascalCase."
- "When writing properties, either variant or component, write them as they are seen or would be written in code." 예: ActionList의 `leadingVisual`.
- "When writing variants, keep the property name as its written in code with lower or camelCase and the values in lowercase."
- "When indicating a boolean property add a "?"." 예: `title?`
- "If a parameter exists but cannot be expressed in Figma (e.g. `alt` or `href`) it is not necessary to include it."
- 체크리스트: "Component name matches the name used for the code component", "Properties and behavior is as close to code as possible".

GitLab Pajamas 원문(요약 인용):

- "Capitalize first character of the key (property name) and use all lowercase for each value." 예: `State: rest, hover, focus, active`.
- "Mark default properties by adding `(default)` after the property name." 예: `Size: sm, md (default), lg`.
- "Keys can be presented conversationally using `is` or `has`." 예: `Has icon: true, false`.
- 관련 property는 주 property 바로 아래에 두고 `↳`를 앞에 붙인다.
- 표준 property 목록을 둔다(`Size: xs, sm, md, lg, xl`, `State: rest, hover, focus, active, disabled`, `Is checked: unchecked, indeterminate, checked` 등).
