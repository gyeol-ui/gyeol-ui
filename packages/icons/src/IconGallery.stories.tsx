import type { Meta, StoryObj } from "@storybook/react-vite";
import type { IconComponent } from "./create-icon.ts";
import * as Icons from "./generated/index.ts";
import { IconGallery } from "./IconGallery.sub/IconGallery.tsx";

// 빌드(scripts/build.ts)가 만든 진입점의 Icon export. Icon이 추가되거나 바뀌어도 이 파일은 고치지 않는다
const icons = Object.entries(Icons).flatMap(([name, value]) =>
  isIconComponent(value) ? [[name, value] as const] : [],
);

const meta: Meta<typeof IconGallery> = {
  title: "Icons",
  component: IconGallery,
  args: { icons, size: 24, label: "", className: "" },
  argTypes: {
    icons: { table: { disable: true } },
    size: { control: { type: "number", min: 8, max: 96, step: 4 } },
    label: {
      control: "text",
      description:
        "비우면 장식용(aria-hidden)이고, 채우면 role=img와 aria-label이 붙는다",
    },
    className: {
      control: "select",
      options: ["", "text-fg-default", "text-fg-muted"],
      description: "색은 글자색(currentColor)을 따른다",
    },
  },
};

export default meta;

type Story = StoryObj<typeof IconGallery>;

/** 모든 Icon을 이름과 함께 보인다 */
export const Gallery: Story = {};

/** `createIcon`을 빼고 Icon 컴포넌트만 고른다. `forwardRef`로 만든 컴포넌트는 `render` 함수를 가진 객체다 */
function isIconComponent(value: unknown): value is IconComponent {
  return typeof value === "object" && value !== null && "render" in value;
}
