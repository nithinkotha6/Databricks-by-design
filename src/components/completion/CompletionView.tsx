"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowRight, Clapperboard, Copy, Download, Printer } from "lucide-react";
import { TRACKS } from "@/content/catalog";
import { GRID } from "@/lib/completion/design";
import { recordFileName, summaryText, type CompletionRecord } from "@/lib/completion/record";
import type { TrackRow } from "@/lib/completion/pdf";
import { useCompletion } from "@/lib/completion/useCompletion";
import { continueTarget } from "@/lib/progress";
import { routes } from "@/lib/routes";
import { useCompletionUi, type Paper } from "@/stores/completion";
import { useProgressStore } from "@/stores/progress";
import { useUiStore } from "@/stores/ui";
import { Button, ButtonLink } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Switch } from "@/components/ui/Switch";
import { CampusMeter } from "@/components/metrics/ProgressRing";
import { SignalBadge } from "@/components/badges/SignalBadge";
import { RecordPage, RouteDetailPage, Sheet } from "./RecordSheet";
import { LearnerNameInput } from "./LearnerNameInput";

const icon = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

/** One record sheet, scaled to the width it is given. */
function ScaledSheet({ children, label }: { children: React.ReactNode; label: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.8);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setK(el.clientWidth / GRID.w);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={wrap} className="w-full overflow-hidden rounded-2 border border-border-default shadow-e2" style={{ height: GRID.h * k }}>
      <div style={{ width: GRID.w, height: GRID.h, transform: `scale(${k})`, transformOrigin: "0 0" }}>
        <Sheet label={label}>{children}</Sheet>
      </div>
    </div>
  );
}

/** The same pages at print size, outside the app chrome, so Print gives the record and nothing else. */
function PrintSheets({ record, tracks, includeRouteDetail, paper }: { record: CompletionRecord; tracks: TrackRow[]; includeRouteDetail: boolean; paper: Paper }) {
  const [pw, ph] = paper === "a4" ? [1122.52, 793.7] : [1056, 816];
  const k = Math.min(pw / GRID.w, ph / GRID.h);
  const pages = includeRouteDetail ? 2 : 1;
  const place = { transform: `translate(${(pw - GRID.w * k) / 2}px, ${(ph - GRID.h * k) / 2}px) scale(${k})`, transformOrigin: "0 0" } as const;
  // Only rendered after hydration (the page shows nothing until then), so `document` is always there.
  return createPortal(
    <div className="lf-print-root">
      <style>{`@page { size: ${paper === "a4" ? "A4" : "letter"} landscape; margin: 0; }`}</style>
      <div className="lf-print-page" style={{ width: pw, height: ph }}>
        <div style={place}>
          <Sheet label="Learning Completion Record">
            <RecordPage record={record} pages={pages} />
          </Sheet>
        </div>
      </div>
      {includeRouteDetail && (
        <div className="lf-print-page" style={{ width: pw, height: ph }}>
          <div style={place}>
            <Sheet label="Learning Completion Record: route detail">
              <RouteDetailPage record={record} tracks={tracks} />
            </Sheet>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(area);
    area.select();
    try {
      return document.execCommand("copy");
    } finally {
      area.remove();
    }
  }
}

/** /completion: the locked state, or the record with Replay, Copy summary, Download PDF and Print. */
export function CompletionView() {
  const { hydrated, completion, state, record } = useCompletion();
  const lessons = useProgressStore((s) => s.lessons);
  const { paper, setPaper, includeRouteDetail, setIncludeRouteDetail, openFilm } = useCompletionUi();
  const announce = useUiStore((s) => s.announce);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ signal: "success" | "danger"; text: string } | null>(null);
  const [manual, setManual] = useState<string | null>(null);

  const tracks = useMemo<TrackRow[]>(
    () =>
      TRACKS.map((t) => ({
        number: t.id,
        name: t.name,
        subject: t.subject,
        lessons: t.lessonSlugs.length,
        completedAt: completion.perTrack.find((p) => p.id === t.id)?.completedAt,
      })),
    [completion],
  );

  const tell = (signal: "success" | "danger", text: string) => {
    setMessage({ signal, text });
    announce(text);
  };

  const copy = async () => {
    if (!record) return;
    const text = summaryText(record);
    if (await copyText(text)) {
      setManual(null);
      tell("success", "Summary copied. Paste it into Teams, email or a review system.");
    } else {
      setManual(text);
      tell("danger", "Couldn’t copy automatically. The summary is shown below to copy by hand.");
    }
  };

  const download = async () => {
    if (!record || busy) return;
    setBusy(true);
    try {
      const { buildRecordPdf } = await import("@/lib/completion/pdf");
      const bytes = await buildRecordPdf({ record, tracks, includeRouteDetail, paper });
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = recordFileName(record);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      tell("success", "PDF downloaded.");
    } catch {
      tell("danger", "The PDF couldn’t be created. Try again, or use Print and choose Save as PDF.");
    } finally {
      setBusy(false);
    }
  };

  if (!hydrated) return <div className="mx-auto w-full max-w-[1100px] px-4 py-10 sm:px-6" aria-busy="true" />;

  const next = continueTarget({ lessons });

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:py-12">
      <p className="type-overline text-text-brand">Learning Completion Record</p>

      {state === "locked" && (
        <>
          <h1 className="mt-2 type-display text-text-primary">Light every building first.</h1>
          <p className="mt-3 max-w-[640px] type-body-l text-text-secondary">
            The completion film and your record unlock when all {completion.lessonsTotal} lessons are complete. They’re built from the progress you actually make, nothing else.
          </p>
          <div className="mt-6 max-w-72">
            <CampusMeter complete={completion.lessons} total={completion.lessonsTotal} />
          </div>
          <p className="mt-2 type-mono-s text-text-secondary">
            {completion.lessons} of {completion.lessonsTotal} lessons · {completion.percent}%
          </p>
          <div className="mt-6">
            <ButtonLink href={next ? routes.lesson(next.lesson.slug, next.step) : routes.home()} variant="primary" trailing={<ArrowRight {...icon} />}>
              {next ? "Continue learning" : "Back to the campus"}
            </ButtonLink>
          </div>
        </>
      )}

      {state === "ready" && record && (
        <>
          <h1 className="mt-2 type-display text-text-primary">The campus is lit.</h1>
          <p className="mt-3 max-w-[640px] type-body-l text-text-secondary">
            You followed one question through every building. Here is your record of it.
          </p>

          <div className="mt-6 max-w-[560px]">
            <label htmlFor="record-learner-name" className="type-label text-text-primary">
              Name on your record <span className="font-normal text-text-secondary">(optional)</span>
            </label>
            <LearnerNameInput id="record-learner-name" describedBy="record-learner-name-hint" placeholder="Your name" />
            <p id="record-learner-name-hint" className="mt-1 type-body-s text-text-secondary">
              Printed on the record and the PDF, which print Latin letters, numbers and common punctuation. You enter it yourself and nobody verifies it; it stays in this browser.{" "}
              {record.named ? "Change it any time and download the PDF again." : "Left empty, the record reads “A learner”."}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Button variant="primary" leading={<Clapperboard {...icon} />} onClick={openFilm}>
              Replay the film
            </Button>
            <Button leading={<Copy {...icon} />} onClick={copy}>
              Copy summary
            </Button>
            <Button leading={<Download {...icon} />} onClick={download} disabled={busy} aria-busy={busy}>
              {busy ? "Preparing PDF…" : "Download PDF"}
            </Button>
            <Button leading={<Printer {...icon} />} onClick={() => window.print()}>
              Print
            </Button>
          </div>

          <div className="mt-3 flex max-w-[560px] flex-wrap items-center justify-between gap-x-6">
            <Switch label="Include route detail page" checked={includeRouteDetail} onChange={setIncludeRouteDetail} className="min-w-[260px]" />
            <SegmentedControl<Paper>
              label="Paper"
              value={paper}
              onChange={setPaper}
              options={[
                { value: "letter", label: "Letter" },
                { value: "a4", label: "A4" },
              ]}
            />
          </div>
          {includeRouteDetail && <p className="type-body-s text-text-secondary">The route detail page lists the date you finished each track, from your own progress.</p>}

          <div className="mt-2 min-h-6" role="status" aria-live="polite">
            {message && message.text && <SignalBadge signal={message.signal}>{message.text}</SignalBadge>}
          </div>
          {manual && (
            <pre className="mt-2 max-w-[560px] rounded-2 border border-border-default bg-surface-sunk p-3 type-mono-s whitespace-pre-wrap text-text-primary select-all">{manual}</pre>
          )}

          <div className="mt-4 flex flex-col gap-6">
            <ScaledSheet label="Learning Completion Record">
              <RecordPage record={record} pages={includeRouteDetail ? 2 : 1} />
            </ScaledSheet>
            {includeRouteDetail && (
              <ScaledSheet label="Learning Completion Record: route detail">
                <RouteDetailPage record={record} tracks={tracks} />
              </ScaledSheet>
            )}
          </div>

          <div className="mt-6">
            <Link href={routes.home()} className="type-body-s text-text-link underline-offset-2 hover:underline">
              Back to the campus
            </Link>
          </div>

          <PrintSheets record={record} tracks={tracks} includeRouteDetail={includeRouteDetail} paper={paper} />
        </>
      )}
    </div>
  );
}
