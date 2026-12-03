import { ChevronRightIcon } from "@gyeol-ui/icons/chevron-right";
import { PlusIcon } from "@gyeol-ui/icons/plus";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { Button } from "./index.ts";

const meta: Meta<typeof Button> = {
  title: "Button",
  component: Button,
  args: { children: "Button", variant: "primary", size: "md", disabled: false },
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["primary", "secondary", "ghost"],
    },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    disabled: { control: "boolean" },
  },
};

export default meta;

type Story = StoryObj<typeof Button>;

/** controls로 `variant`, `size`, `disabled`를 바꿔 본다 */
export const Default: Story = {};

/** Figma `Button`의 `variant` × `size` 조합이다 */
export const Variants: Story = {
  render: (args) => <VariantGrid {...args} />,
};

/** 비활성 색은 opacity가 아니라 `bg-disabled`, `fg-disabled` 토큰으로 그린다 */
export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => <VariantGrid {...args} />,
};

/** Icon은 children에 라벨과 함께 넣는다. 크기와 간격은 `size`가 정한다 */
export const WithIcon: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {SIZES.map((size) => (
        <div key={size} className="flex items-center gap-4">
          <Button {...args} size={size}>
            <PlusIcon />
            추가
          </Button>
          <Button {...args} size={size}>
            다음
            <ChevronRightIcon />
          </Button>
          <Button {...args} size={size}>
            <PlusIcon />
            추가하고 다음
            <ChevronRightIcon />
          </Button>
        </div>
      ))}
    </div>
  ),
};

function VariantGrid(args: ComponentProps<typeof Button>) {
  return (
    <div className="flex flex-col gap-4">
      {VARIANTS.map((variant) => (
        <div key={variant} className="flex items-center gap-4">
          {SIZES.map((size) => (
            <Button key={size} {...args} variant={variant} size={size}>
              {`${variant} ${size}`}
            </Button>
          ))}
        </div>
      ))}
    </div>
  );
}

const VARIANTS = ["primary", "secondary", "ghost"] as const;
const SIZES = ["sm", "md", "lg"] as const;
