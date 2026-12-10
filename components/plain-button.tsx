"use client";

// Plain (non-glass) controls. Glass is kept for the big buttons only; small pills
// and inline actions use these so the page is calmer. Same props as the glass
// versions they replace, so swapping back is a one-word change.

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Size = "sm" | "md" | "lg";

const sizes: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5",
  md: "h-10 gap-2 px-5 text-sm [&_svg]:size-4",
  lg: "h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]",
};

export function PlainButton({
  size = "md",
  icon,
  iconPosition = "end",
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: Size;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  material?: string;
}) {
  // `material` is accepted for drop-in compatibility with GlassButton and ignored.
  const { material: _m, ...props } = rest as typeof rest & { material?: string };
  void _m;
  const corners = /(^|\s)!?rounded-/.test(className) ? "" : "rounded-full";
  return (
    <button
      type={type}
      {...props}
      className={`inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap border border-black/10 font-semibold outline-none transition-colors hover:brightness-95 focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:shrink-0 ${corners} ${sizes[size]} ${className}`}
    >
      {icon && iconPosition === "start" && icon}
      {children}
      {icon && iconPosition === "end" && icon}
    </button>
  );
}
