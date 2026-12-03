"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import {
  forwardRef,
  type ComponentRef,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from "react";
import { mergeClassName } from "../../@shared/merge-class-name.ts";

// 컴포넌트 기반 도구(conformance, 빌드, Tailwind 클래스 생성)를 검증하는 임시 Part다. 실제 Part와 같은 방식으로 만들고, export하지 않는다. Button 스펙에서 지운다

export const FixtureButton: ForwardRefExoticComponent<
  FixtureButton.Props & RefAttributes<ComponentRef<typeof BaseButton>>
> = forwardRef<ComponentRef<typeof BaseButton>, FixtureButton.Props>(
  function FixtureButton({ tone, className, ...props }, ref) {
    return (
      <BaseButton
        ref={ref}
        className={mergeClassName(fixtureButtonVariants({ tone }), className)}
        {...props}
      />
    );
  },
);

export namespace FixtureButton {
  export interface Props
    extends BaseButton.Props, VariantProps<typeof fixtureButtonVariants> {}
  export type State = BaseButton.State;
}

// 공개 타입(Props)이 이 변수의 타입을 참조하므로 isolatedDeclarations가 타입을 적게 한다. 값을 잘못 적으면 cva 결과와 맞지 않아 타입 오류가 난다
const fixtureButtonVariants: (props?: {
  tone?: "accent" | "subtle" | null | undefined;
}) => string = cva(
  "rounded-md px-4 py-2 text-label-md shadow-raised focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-outline-focus data-disabled:opacity-50",
  {
    variants: {
      tone: {
        accent: "bg-bg-accent text-fg-on-accent",
        subtle: "bg-bg-subtle text-fg-default",
      },
    },
    defaultVariants: { tone: "accent" },
  },
);
