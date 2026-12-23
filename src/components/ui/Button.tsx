import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Buttons — Visual Bible 4.3 and 13.2.
 * Heights 28 (sm), 36 (md, default), 44 (lg and touch); 16 px horizontal padding; `radius-2`.
 * Primary is lava (`action/primary`); secondary is the neutral `action/secondary`.
 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "link";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    "bg-action-primary text-action-primary-label hover:bg-action-primary-hover active:bg-action-primary-hover",
  secondary:
    "bg-action-secondary text-action-secondary-label border border-action-secondary-border hover:bg-action-secondary-hover",
  ghost: "text-text-primary hover:bg-surface-hover",
  link: "text-text-link underline-offset-2 hover:underline h-auto! px-0!",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "h-7 px-4 gap-1.5",
  md: "h-9 px-4 gap-2",
  lg: "h-11 px-4 gap-2",
};

export function buttonClasses(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center rounded-2 type-label whitespace-nowrap select-none",
    "transition-colors duration-80 ease-standard",
    "disabled:opacity-40 disabled:pointer-events-none aria-disabled:opacity-40 aria-disabled:pointer-events-none",
    SIZE[size],
    VARIANT[variant],
    className,
  );
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leading?: ReactNode;
  trailing?: ReactNode;
}

export function Button({
  variant,
  size,
  leading,
  trailing,
  className,
  children,
  type = "button",
  ...rest
}: CommonProps & ComponentPropsWithoutRef<"button">) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...rest}>
      {leading}
      {children}
      {trailing}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  leading,
  trailing,
  className,
  children,
  href,
  ...rest
}: CommonProps & ComponentPropsWithoutRef<typeof Link>) {
  return (
    <Link href={href} className={buttonClasses(variant, size, className)} {...rest}>
      {leading}
      {children}
      {trailing}
    </Link>
  );
}
