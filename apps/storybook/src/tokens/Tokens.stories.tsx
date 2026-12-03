import publicTokens from "@gyeol-ui/tokens/tokens.json" with { type: "json" };
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TokenSection } from "./Tokens.sub/TokenSection.tsx";
import { TypographySection } from "./Tokens.sub/TypographySection.tsx";
import { groupTokensByCategory } from "./@shared/group-tokens-by-category.ts";

// 공개 토큰 목록을 범주별로 나눈다. 토큰이 추가되거나 바뀌어도 이 파일은 고치지 않는다
const groups = groupTokensByCategory(publicTokens);

const meta: Meta<typeof TokenSection> = {
  title: "Tokens",
  component: TokenSection,
  parameters: { controls: { disable: true } },
};

export default meta;

type Story = StoryObj<typeof TokenSection>;

/**
 * Semantic 색(`alpha` 그룹 포함). Primitive 색은 공개 API가 아니라 보여주지 않는다.
 * `outline` Role 색은 포커스 링 스토리에서 width, offset과 함께 보여준다
 */
export const Color: Story = {
  args: { category: "color", tokens: groups.color },
};

/** 간격(`spacing.*`). 막대 길이가 값이다 */
export const Spacing: Story = {
  args: { category: "spacing", tokens: groups.spacing },
};

/** 모서리(`radius.*`). 상자의 모서리 반경이 값이다 */
export const Radius: Story = {
  args: { category: "radius", tokens: groups.radius },
};

/** 테두리 두께(`border.width.*`). 상자의 테두리 두께가 값이다. 테두리 색은 Semantic `border` Role이라 색 스토리에 있다 */
export const BorderWidth: Story = {
  args: { category: "borderWidth", tokens: groups.borderWidth },
};

/**
 * 모션(`motion.duration.*`, `motion.easing.*`). 표에 포인터를 올리면 막대가 함께 움직인다.
 * duration은 linear로 그 시간 동안, easing은 1초 동안 그 곡선으로 움직인다
 */
export const Motion: Story = {
  args: { category: "motion", tokens: groups.motion },
};

/**
 * 포커스 링(`outline.width.*`, `outline.offset.*`, `outline` Role 색).
 * 이름이 같은 세 Token을 함께 쓴다(`outline-focus outline-offset-focus outline-outline-focus`).
 * Tab으로 버튼에 포커스를 옮기면 그 링이 보인다
 */
export const FocusRing: Story = {
  args: { category: "focusRing", tokens: groups.focusRing },
};

/** Text Style(`typography.*`). 필드의 계산된 값과, 그 Style로 쓴 한국어·영어 예문이다. 글꼴은 Pretendard다 */
export const Typography: StoryObj = {
  render: () => <TypographySection tokens={groups.typography} />,
};

/**
 * Effect Style(`shadow.*`). 상자의 그림자가 값이다.
 * 그림자 색은 Semantic `shadow` Role이라, 툴바에서 Color Scheme을 바꾸면 그림자 색도 바뀐다
 */
export const Shadow: Story = {
  args: { category: "shadow", tokens: groups.shadow },
};
