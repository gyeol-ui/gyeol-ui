# Figma 컴포넌트와 property 이름은 React 코드의 이름을 글자 그대로 쓴다

Figma 라이브러리의 component set 이름은 React 값 이름(`Button`, `Tabs`)을, Part는 코드 경로(`Tabs.Tab`)를, VARIANT property는 prop 이름과 `cva` key(`variant=primary, size=md`, `disabled=true`)를 글자 그대로 쓴다. Figma 문서의 예시(`Size`)나 GitLab Pajamas(`State: rest, hover`)처럼 property 이름을 대문자로 시작하는 쪽이 디자이너에게 더 익숙할 수 있지만 고르지 않았다. Code Connect template의 `getEnum`은 Figma 값과 key를 정확히 비교하고, 자식 instance는 레이어 이름으로 찾는다. 이름이 다르면 template마다 변환표를 두어야 하고, 그 변환표가 다시 어긋날 수 있다. 같은 목적을 가진 GitHub Primer도 코드 이름을 그대로 쓴다.

## 검토한 대안

- **Figma에서는 읽기 좋은 이름을 쓰고 기계적으로 바꾸기(`Variant=Primary`, `Show icon` ↔ `variant="primary"`, `showIcon`)**: 대소문자 변환은 기계적으로 되지만, `md` ↔ `Medium` 같은 값은 변환표가 필요하다.
- **Figma property와 React props를 비교하는 검사(로드맵의 Figma ③)를 두고 이름은 자유롭게 짓기**: prop은 자주 바뀌지 않아 검사를 만들고 유지하는 비용에 비해 막는 일이 적다. ③은 보류했다.

## 결과

- Figma 오른쪽 패널의 property 이름이 소문자로 시작하고, 여러 단어면 camelCase(`showIcon`)가 된다.
- 코드에서 prop 이름이나 `cva` key를 바꾸면 Figma 라이브러리의 이름도 바꿔야 한다. Figma에서 property 이름을 바꾸면 BOOLEAN, TEXT, INSTANCE_SWAP의 id가 바뀐다.
- 코드에 없는 Figma 전용 property는 `interaction`(hover, 눌림, 포커스) 하나만 예약해 둔다.
