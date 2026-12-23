"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { useUiStore } from "@/stores/ui";
import { Dialog } from "@/components/ui/Dialog";
import { Kbd } from "@/components/ui/Kbd";
import { TrackIcon } from "@/components/icons/TrackIcon";
import { StepKindIcon } from "@/components/icons/StepKindIcon";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";
import type { StepKind } from "@/types/curriculum";
import type { SearchDoc, SearchGroup } from "@/types/dictionary";

/**
 * Search — Visual Bible 11.5. Results are grouped into Lessons, Steps, Field Guide objects, and
 * Databricks terms, each with its glyph. Real names are searchable: `_delta_log`, `AQE`, or
 * `cloud_files_state` jump to the right step. The index loads on first open.
 */
const GROUPS: Array<{ id: SearchGroup; label: string; limit: number }> = [
  { id: "lesson", label: "Lessons", limit: 6 },
  { id: "step", label: "Steps", limit: 8 },
  { id: "object", label: "Field Guide", limit: 6 },
  { id: "term", label: "Databricks terms", limit: 6 },
];

let indexPromise: Promise<readonly SearchDoc[]> | null = null;
const loadIndex = () => (indexPromise ??= import("@/content/generated/search-index").then((m) => m.SEARCH_DOCS));

const normalize = (s: string) => s.toLowerCase().replace(/[`*]/g, "").replace(/&/g, "and").replace(/\s+/g, " ").trim();

function score(doc: SearchDoc, tokens: string[]): number {
  const title = normalize(doc.title);
  let total = 0;
  for (const token of tokens) {
    if (title.startsWith(token)) total += 4;
    else if (title.includes(token)) total += 3;
    else if (doc.keywords.includes(token)) total += 1;
    else return 0;
  }
  return total;
}

function ResultGlyph({ doc }: { doc: SearchDoc }) {
  if (doc.group === "lesson" && doc.glyph) return <TrackIcon trackId={doc.glyph} size={16} />;
  if (doc.group === "step" && doc.glyph) return <StepKindIcon kind={doc.glyph as StepKind} size={16} />;
  if (doc.group === "object" && doc.glyph) return <ObjectGlyph id={doc.glyph} size={16} />;
  return <BookOpen size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />;
}

export function SearchPalette() {
  const open = useUiStore((s) => s.searchOpen);
  const setOpen = useUiStore((s) => s.setSearchOpen);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [docs, setDocs] = useState<readonly SearchDoc[] | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (open && !docs) void loadIndex().then(setDocs);
  }, [open, docs]);

  const groups = useMemo(() => {
    const tokens = normalize(query).split(" ").filter(Boolean);
    if (!docs || tokens.length === 0) return [];
    const found = GROUPS.map((group) => ({
      ...group,
      results: docs
        .filter((d) => d.group === group.id)
        .map((doc) => ({ doc, score: score(doc, tokens) }))
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, group.limit)
        .map((r) => r.doc),
    })).filter((g) => g.results.length > 0);
    // Each group's offset into the flat, keyboard-navigable result list.
    return found.map((g, i) => ({ ...g, offset: found.slice(0, i).reduce((sum, prev) => sum + prev.results.length, 0) }));
  }, [docs, query]);

  const flat = groups.flatMap((g) => g.results);
  const activeIndex = Math.min(active, Math.max(0, flat.length - 1));

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };

  const go = (doc: SearchDoc | undefined) => {
    if (!doc) return;
    close();
    router.push(doc.href);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!flat.length) return;
      setActive((activeIndex + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(flat[activeIndex]);
    }
  };

  return (
    <Dialog open={open} onClose={close} title="Search" width={640} hideHeader initialFocus={input}>
      <div className="flex h-14 items-center gap-3 border-b border-border-subtle px-4">
        <Search size={20} strokeWidth={1.75} absoluteStrokeWidth className="shrink-0 text-text-secondary" aria-hidden />
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded={flat.length > 0}
          aria-controls={listId}
          aria-activedescendant={flat.length ? `${listId}-${activeIndex}` : undefined}
          aria-label="Search lessons, objects, terms"
          placeholder="Search lessons, objects, terms"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="h-full flex-1 bg-transparent type-body text-text-primary outline-none placeholder:text-text-secondary [&::-webkit-search-cancel-button]:appearance-none"
        />
        <Kbd>Esc</Kbd>
      </div>
      {/* Scrollable results must be reachable by keyboard (axe: scrollable-region-focusable). */}
      <div className="max-h-[56vh] overflow-y-auto p-2" tabIndex={groups.length > 0 ? 0 : undefined}>
        {!query.trim() && (
          <p className="px-3 py-6 type-body-s text-text-secondary">
            Search lessons, steps, Field Guide objects, and Databricks terms. Real names work too: try{" "}
            <code className="type-mono-s text-text-primary">_delta_log</code>, <code className="type-mono-s text-text-primary">AQE</code>, or{" "}
            <code className="type-mono-s text-text-primary">cloud_files_state</code>.
          </p>
        )}
        {query.trim() && docs && flat.length === 0 && (
          <p className="px-3 py-6 type-body-s text-text-secondary">Nothing on the campus matches “{query.trim()}”.</p>
        )}
        {groups.length > 0 && (
          <div id={listId} role="listbox" aria-label="Results">
            {groups.map((group) => (
              <div key={group.id} role="group" aria-label={group.label} className="mb-2">
                <div aria-hidden="true" className="px-3 pt-2 pb-1 type-overline text-text-secondary">
                  {group.label}
                </div>
                {group.results.map((doc, i) => {
                  const index = group.offset + i;
                  const selected = index === activeIndex;
                  return (
                    <div
                      key={`${doc.group}-${doc.href}-${doc.title}`}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => go(doc)}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-3 rounded-2 px-3 py-1.5",
                        selected ? "bg-surface-sunk" : "hover:bg-surface-hover",
                      )}
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-1 bg-surface-sunk text-text-primary">
                        <ResultGlyph doc={doc} />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate type-body-s font-medium text-text-primary">{doc.title}</span>
                        <span className={cn("truncate text-text-secondary", doc.group === "object" ? "type-mono-s" : "type-body-s")}>
                          {doc.subtitle}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </Dialog>
  );
}
