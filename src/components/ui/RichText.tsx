import { Fragment } from "react";
import { cn } from "@/lib/cn";

/**
 * Renders curriculum text: `inline code` becomes DM Mono (the machine voice, Visual Bible 3),
 * everything else stays in the surrounding type style.
 */
export function RichText({ text, className, codeClassName }: { text: string; className?: string; codeClassName?: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <span className={className}>
      {parts.map((part, i) =>
        part.startsWith("`") && part.endsWith("`") && part.length > 1 ? (
          <code key={i} className={cn("font-mono text-[0.9em] font-medium", codeClassName)}>
            {part.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </span>
  );
}

export const plainText = (text: string) => text.replace(/`/g, "");

/** Panel copy: **bold terms** at weight 600 and `inline code` in DM Mono (screen spec A.6). */
export function InlineMarkdown({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <span className={className}>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
          <strong key={i} className="font-semibold">
            <RichText text={part.slice(2, -2)} />
          </strong>
        ) : part.startsWith("`") && part.endsWith("`") && part.length > 1 ? (
          <code key={i} className="font-mono text-[0.9em] font-medium">
            {part.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </span>
  );
}
