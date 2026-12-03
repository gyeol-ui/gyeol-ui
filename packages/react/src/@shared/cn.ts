import { tailwindMergeConfig } from "@gyeol-ui/tailwind/tailwind-merge";
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * 클래스를 이어 붙이고, 겹치는 Tailwind 클래스는 뒤에 온 것만 남긴다. 사용자의 `className`은 마지막 인자로 넘긴다.
 * 기본 `tailwind-merge`는 토큰 이름을 몰라 `text-body-md`를 글자색으로 오인하므로 `@gyeol-ui/tailwind`의 설정을 넣는다.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const twMerge = extendTailwindMerge(tailwindMergeConfig);
