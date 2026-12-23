import { forwardRef, type ComponentPropsWithoutRef } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { iconStroke } from "@/lib/step-kinds";

/**
 * Icon button — top bar (36 × 36, 20 px icon) and transport controls.
 * Always labelled for assistive tech; the label doubles as the native tooltip.
 */
type IconButtonProps = {
  icon: LucideIcon;
  label: string;
  size?: 24 | 28 | 36;
  iconSize?: 16 | 20;
  pressed?: boolean;
} & Omit<ComponentPropsWithoutRef<"button">, "children">;

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon: Icon, label, size = 36, iconSize = 20, pressed, className, type = "button", title, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      aria-pressed={pressed}
      title={title ?? label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-2 text-text-secondary",
        "transition-colors duration-80 ease-standard hover:bg-surface-hover hover:text-text-primary",
        "disabled:opacity-40 disabled:pointer-events-none",
        pressed && "bg-surface-sunk text-text-primary",
        size === 36 ? "size-9" : size === 28 ? "size-7" : "size-6",
        className,
      )}
      {...rest}
    >
      <Icon size={iconSize} strokeWidth={iconStroke(iconSize)} absoluteStrokeWidth aria-hidden />
    </button>
  );
});
