"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { LoaderCircleIcon } from "@gyeol-ui/icons/loader-circle";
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
 * `loading`이면 그 span을 `opacity-0`으로 숨겨 너비를 유지하고, 가운데에 스피너와 `loadingLabel`(`sr-only`)을 그린다.
 * `visibility: hidden`은 라벨을 접근성 트리에서 빼고, `text-transparent`는 forced-colors에서 덮어써지므로 쓰지 않는다.
 */
export const Button: ForwardRefExoticComponent<
  PropsWithoutRef<Button.Props> & RefAttributes<ComponentRef<typeof BaseButton>>
> = forwardRef<ComponentRef<typeof BaseButton>, Button.Props>(function Button(
  {
    variant,
    size,
    loading = false,
    loadingLabel = "로딩중",
    className,
    children,
    ...props
  },
  ref,
) {
  return (
    <BaseButton
      ref={ref}
      className={mergeClassName(buttonVariants({ variant, size }), className)}
      {...props}
      // Base UI가 disabled에서 aria-disabled와 data-disabled를 붙이고, focusableWhenDisabled로 포커스를 남긴다
      {...(loading && {
        disabled: true,
        focusableWhenDisabled: true,
        "data-loading": "",
      })}
    >
      <span className={buttonContentVariants({ size })}>{children}</span>
      {/* 공백 글자는 이름이 "저장로딩중"으로 붙지 않게 한다. 이름 계산은 요소의 display로 띄어 쓸지 정하므로 CSS에 기대지 않으려는 것이다.
          flex 컨테이너는 공백만 있는 글자를 그리지 않아 너비에 영향이 없다 */}
      {loading && " "}
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          {/* 진행 중을 알리는 데 필요한 움직임이라 reduced motion에서도 돈다(WCAG 2.3.3의 essential) */}
          <LoaderCircleIcon className={spinnerVariants({ size })} />
          <span className="sr-only">{loadingLabel}</span>
        </span>
      )}
    </BaseButton>
  );
});

export namespace Button {
  export interface Props
    extends BaseButton.Props, VariantProps<typeof buttonVariants> {
    /** 진행 중. 클릭을 막고 포커스는 유지하며, 너비를 그대로 둔 채 가운데에 스피너를 보여 준다. `disabled`와 함께 켜면 loading이 이긴다 */
    loading?: boolean;
    /** loading 중 라벨 뒤에 붙어 스크린 리더가 읽는 문구. 기본값 `"로딩중"` */
    loadingLabel?: string;
  }
  export type State = BaseButton.State;
}

// hover·active 색은 비활성(loading 포함)에서 걸리지 않게 `not-data-disabled:`로 묶는다.
// 비활성 색은 loading에서 걸리지 않게 `not-data-loading:`으로 묶는다. loading에는 `data-disabled`도 붙지만 variant 색으로 보인다.
// 모든 variant에 같은 두께의 테두리를 두어(secondary 말고는 투명) variant가 바뀌어도 크기가 같게 한다
const buttonVariants: (props?: {
  variant?: "primary" | "secondary" | "ghost" | undefined;
  size?: "sm" | "md" | "lg" | undefined;
}) => string = cva(
  "group/button relative inline-flex cursor-pointer items-center justify-center rounded-md border-default border-transparent transition-colors select-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-outline-focus data-disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        primary:
          "bg-bg-accent text-fg-on-accent not-data-disabled:hover:bg-bg-accent-hover not-data-disabled:active:bg-bg-accent-active data-disabled:not-data-loading:bg-bg-disabled data-disabled:not-data-loading:text-fg-disabled",
        secondary:
          "border-border-accent text-fg-accent not-data-disabled:hover:bg-bg-accent not-data-disabled:hover:text-fg-on-accent not-data-disabled:active:bg-bg-accent not-data-disabled:active:text-fg-on-accent data-disabled:not-data-loading:border-border-default data-disabled:not-data-loading:text-fg-disabled",
        ghost:
          "text-fg-default not-data-disabled:hover:bg-bg-subtle-hover not-data-disabled:active:bg-bg-subtle-active data-disabled:not-data-loading:text-fg-disabled",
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
  size?: "sm" | "md" | "lg" | undefined;
}) => string = cva(
  "inline-flex items-center group-data-loading/button:opacity-0 [&_svg]:shrink-0",
  {
    variants: {
      size: {
        sm: "gap-1 [&_svg]:size-4",
        md: "gap-2 [&_svg]:size-4",
        lg: "gap-2 [&_svg]:size-5",
      },
    },
    defaultVariants: { size: "md" },
  },
);

// 스피너는 Icon과 같은 크기이고 variant의 글자색(currentColor)을 쓴다
const spinnerVariants: (props?: {
  size?: "sm" | "md" | "lg" | undefined;
}) => string = cva("shrink-0 animate-spin", {
  variants: {
    size: { sm: "size-4", md: "size-4", lg: "size-5" },
  },
  defaultVariants: { size: "md" },
});
