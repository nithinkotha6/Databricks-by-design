"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { IconButton } from "./IconButton";

/**
 * Modal dialog on the native <dialog> element: focus trap, Esc, and top layer come for free.
 * `surface/panel`, `radius-4`, `e3`, over the `scrim` (Visual Bible 13.1, 13.5).
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  width = 560,
  className,
  hideHeader,
  initialFocus,
  placement = "center",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  width?: number;
  className?: string;
  hideHeader?: boolean;
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** "sheet" docks to the bottom edge, as the small-screen step list does (Visual Bible 11.7). */
  placement?: "center" | "sheet";
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      initialFocus?.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, initialFocus]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      style={placement === "center" ? { width: `min(${width}px, calc(100vw - 32px))` } : undefined}
      className={cn(
        "overflow-hidden border-0 bg-surface-panel p-0 text-text-primary shadow-e3 backdrop:bg-scrim",
        placement === "center"
          ? "m-auto mt-[12vh] max-h-[76vh] rounded-4"
          : "mx-0 mt-auto mb-0 max-h-[80dvh] w-full max-w-none rounded-t-4 rounded-b-none",
        className,
      )}
    >
      {open && (
        <div className={cn("flex flex-col", placement === "center" ? "max-h-[76vh]" : "max-h-[80dvh]")}>
          {!hideHeader && (
            <header className="flex items-start justify-between gap-4 border-b border-border-subtle px-6 py-4">
              <div>
                <h2 className="type-h3">{title}</h2>
                {description && <p className="mt-1 type-body-s text-text-secondary">{description}</p>}
              </div>
              <IconButton icon={X} label="Close" size={28} onClick={onClose} />
            </header>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </div>
      )}
    </dialog>
  );
}
