import type { Meta, StoryObj } from "@storybook/react-vite";
import { FixtureButton } from "./FixtureButton.tsx";

// 임시 fixture의 스토리다. Storybook에서 axe가 돌고 컴포넌트 클래스가 생성되는지 확인한다.
// '!dev' 태그로 사이드바에서는 숨기고, addon-vitest 테스트에는 넣는다. Button 스펙에서 fixture와 함께 지운다
const meta: Meta<typeof FixtureButton> = {
  title: "Fixture/FixtureButton",
  component: FixtureButton,
  tags: ["!dev"],
  args: { children: "버튼" },
  argTypes: {
    tone: { control: "inline-radio", options: ["accent", "subtle"] },
  },
};

export default meta;

type Story = StoryObj<typeof FixtureButton>;

export const Default: Story = {};
