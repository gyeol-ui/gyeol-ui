"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import {
  forwardRef,
  type ComponentRef,
  type ForwardRefExoticComponent,
  type PropsWithoutRef,
  type RefAttributes,
} from "react";
import { mergeClassName } from "../@shared/merge-class-name.ts";

/**
 * 동작을 실행하는 버튼. Base UI `Button`을 감싸고 `variant`와 `size`로 모양을 고른다.
 * children은 항상 `span` 하나로 감싼다. 상태에 따라 DOM 구조가 바뀌지 않게 하고, 그 안의 Icon(`svg`) 크기를 size에 맞추려는 것이다.
 */
export const Button: ForwardRefExoticComponent<
  PropsWithoutRef<Button.Props> & RefAttributes<ComponentRef<typeof BaseButton>>
> = forwardRef<ComponentRef<typeof BaseButton>, Button.Props>(function Button(
  { variant, size, className, children, ...props },
  ref,
) {
  return (
    <BaseButton
      ref={ref}
      className={mergeClassName(buttonVariants({ variant, size }), className)}
      {...props}
    >
      <span className={buttonContentVariants({ size })}>{children}</span>
    </BaseButton>
  );
});

export namespace Button {
  export interface Props
    extends BaseButton.Props, VariantProps<typeof buttonVariants> {}
  export type State = BaseButton.State;
}

// Tailwind는 `data-disabled:` 규칙을 `hover:`·`active:` 뒤에 내보내므로, 비활성 버튼에 포인터를 올려도 비활성 색이 이긴다.
// 모든 variant에 같은 두께의 테두리를 두어(secondary 말고는 투명) variant가 바뀌어도 크기가 같게 한다
const buttonVariants: (props?: {
  variant?: "primary" | "secondary" | "ghost" | null | undefined;
  size?: "sm" | "md" | "lg" | null | undefined;
}) => string = cva(
  "inline-flex cursor-pointer items-center justify-center rounded-md border-default border-transparent transition-colors select-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-outline-focus data-disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        primary:
          "bg-bg-accent text-fg-on-accent hover:bg-bg-accent-hover active:bg-bg-accent-active data-disabled:bg-bg-disabled data-disabled:text-fg-disabled",
        secondary:
          "border-border-accent text-fg-accent hover:bg-bg-accent hover:text-fg-on-accent active:bg-bg-accent active:text-fg-on-accent data-disabled:border-border-default data-disabled:bg-transparent data-disabled:text-fg-disabled",
        ghost:
          "text-fg-default hover:bg-bg-subtle-hover active:bg-bg-subtle-active data-disabled:bg-transparent data-disabled:text-fg-disabled",
      },
      size: {
        sm: "h-8 px-3 text-label-sm",
        md: "h-10 px-4 text-label-md",
        lg: "h-12 px-6 text-label-md",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

// Icon 크기는 Button의 size가 정한다. 사용자가 Icon에 준 크기 클래스(`size-6`)보다 명시도가 높은 자손 선택자(`[&_svg]:`)로 준다
const buttonContentVariants: (props?: {
  size?: "sm" | "md" | "lg" | null | undefined;
}) => string = cva("inline-flex items-center [&_svg]:shrink-0", {
  variants: {
    size: {
      sm: "gap-1 [&_svg]:size-4",
      md: "gap-2 [&_svg]:size-4",
      lg: "gap-2 [&_svg]:size-5",
    },
  },
  defaultVariants: { size: "md" },
});
