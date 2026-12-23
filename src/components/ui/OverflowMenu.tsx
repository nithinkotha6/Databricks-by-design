"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import { cn } from "@/lib/cn";
import { IconButton } from "./IconButton";

/**
 * Overflow menu — the panel header's 24 px "⋯" (screen spec A.6). A popover on
 * `surface/raised` + `e2`, `radius-3`; closes on Esc, outside click, or selection.
 */
export interface MenuItem {
  label: string;
  onSelect: () => void;
  hint?: ReactNode;
}

export function OverflowMenu({ items, label = "More options", className }: { items: MenuItem[]; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className={cn("relative", className)}>
      <IconButton
        ref={button}
        icon={Ellipsis}
        label={label}
        size={24}
        iconSize={16}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
      />
      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute top-7 right-0 z-30 min-w-56 rounded-3 bg-surface-raised p-1 shadow-e2"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className="flex h-9 w-full items-center justify-between gap-4 rounded-2 px-3 text-left type-body-s text-text-primary hover:bg-surface-hover"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              {item.label}
              {item.hint}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
