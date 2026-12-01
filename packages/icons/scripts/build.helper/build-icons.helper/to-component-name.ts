/**
 * Icon 이름(kebab-case)을 React 컴포넌트 이름으로 바꾼다. `Icon` 접미어는 `Menu` 같은 컴포넌트 이름과 부딪치지 않게 하려는 것이다.
 * @example
 * toComponentName("chevron-down") // "ChevronDownIcon"
 */
export const toComponentName = (iconName: string): string =>
  `${iconName
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("")}Icon`;
