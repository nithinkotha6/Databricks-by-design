import { cn } from "@/lib/cn";
import type { StepKind } from "@/types/curriculum";

/** Card — `surface/raised` + `e1`, 1 px `border/default`, `radius-3`, 16 px padding (screen spec A.6). */
export function Card({
  as: Tag = "div",
  className,
  children,
  ...rest
}: { as?: "div" | "section" | "article" | "li" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("rounded-3 border border-border-default bg-surface-raised p-4 shadow-e1", className)} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * Note callout — Visual Bible 10.1: a 3 px left rule in the current step-kind tone, 13 px left
 * padding, the title in `overline` in the tone's text color, one or two sentences in `body-s`.
 */
export type NoteTitle = "Note" | "Tip" | "Real name" | "Watch for" | "Synapse";

export function NoteCallout({
  kind,
  title,
  children,
  className,
}: {
  kind: StepKind;
  title: NoteTitle;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <aside data-kind={kind} className={cn("border-l-[3px] border-tone pl-[13px]", className)}>
      <h3 className="type-overline text-tone">{title}</h3>
      <p className="mt-1 type-body-s text-text-primary">{children}</p>
    </aside>
  );
}
