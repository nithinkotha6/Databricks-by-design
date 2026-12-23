"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { LESSON_INDEX, TRACKS } from "@/content/catalog";
import { STEP_KIND_ORDER } from "@/lib/step-kinds";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Kbd } from "@/components/ui/Kbd";
import { Slider } from "@/components/ui/Slider";
import { Switch } from "@/components/ui/Switch";
import { Mark, Wordmark } from "@/components/brand/Mark";
import { RealNameChip, StepKindChip } from "@/components/badges/StepKindChip";
import { SignalBadge, type Signal } from "@/components/badges/SignalBadge";
import { LAYER_ORDER, LayerBadge } from "@/components/badges/LayerBadge";
import { DifficultyBadge } from "@/components/badges/DifficultyBadge";
import { GovernanceBadge, KeyTab, LiveBadge, PhotonBadge } from "@/components/badges/StatusBadges";
import { Stamp } from "@/components/badges/Stamp";
import { FactsGrid, FactsMini, type Fact } from "@/components/metrics/Facts";
import { FactoryLog, type FactoryEvent } from "@/components/metrics/FactoryLog";
import { CampusMeter, ProgressRing, StatusRing } from "@/components/metrics/ProgressRing";
import { Card, NoteCallout } from "@/components/cards/Card";
import { InspectCard, PredictCard, RecapCheckCard, UpNextCard } from "@/components/cards/ActionCards";
import { LessonCard } from "@/components/cards/LessonCard";
import { TrackRow } from "@/components/cards/TrackRow";
import { HoverCard } from "@/components/cards/HoverCard";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";
import { ControlPanel, ControlSegmented, ControlTray, Legend, ShowMeLink, SimClock, ZoneSign } from "@/components/lesson/SceneOverlays";
import { SceneGround } from "@/components/lesson/SceneGround";
import { ViewToggle } from "@/components/lesson/ViewToggle";

/* Internal component gallery: every reusable platform component, rendered with sample values
   (marked as samples). Lessons supply real values from their storyboards. */

const SWATCHES: Array<{ group: string; tokens: string[] }> = [
  { group: "Surfaces", tokens: ["bg-app", "bg-scene", "surface-panel", "surface-raised", "surface-sunk", "surface-hover", "surface-selected"] },
  { group: "Borders and text", tokens: ["border-subtle", "border-default", "border-strong", "text-primary", "text-secondary", "text-link", "text-brand"] },
  { group: "Actions", tokens: ["action-primary", "action-primary-hover", "action-secondary", "focus-ring", "progress-fill", "progress-track", "token-lava"] },
  { group: "Signals", tokens: ["success-fill", "success-text", "warning-fill", "warning-text", "danger-fill", "danger-text", "info-fill", "info-text"] },
  { group: "Medallion", tokens: ["mat-raw-top", "mat-bronze-top", "mat-silver-top", "mat-gold-top", "mat-raw-base", "mat-bronze-base", "mat-silver-base", "mat-gold-base"] },
  { group: "Photon and governance", tokens: ["photon-top", "photon-base", "photon-right", "photon-edge", "gov-top", "gov-base", "gov-right", "gov-tint"] },
  { group: "Materials", tokens: ["mat-crate-top", "mat-paper-top", "mat-machine-top", "mat-machine-base", "mat-belt-base", "code-bg"] },
];

const TYPE = [
  "display",
  "h1",
  "h2",
  "h3",
  "body-l",
  "body",
  "body-s",
  "label",
  "overline",
  "sign-l",
  "sign-m",
  "sign-s",
  "mono-l",
  "mono-m",
  "mono-s",
  "mono-xs",
] as const;

const SAMPLE_FACTS: Fact[] = [
  { id: "files", label: "Files read", value: 2, unit: "of 412", delta: -410, better: "lower", sub: "sample value" },
  { id: "bytes", label: "Bytes read", value: 128, unit: "MB", delta: 0 },
  { id: "time", label: "Answered in", value: 412, unit: "ms", live: true },
  { id: "state", label: "Version", value: "v12 committed", better: "none" },
];

const SAMPLE_LOG: FactoryEvent[] = [
  { id: "1", time: "00:00:08", signal: "info", text: "Data files written · 1 add" },
  { id: "2", time: "00:00:12", signal: "success", text: "v12 committed · 1 remove · 1 add" },
  { id: "3", time: "00:00:14", signal: "warning", text: "Stage 3 spilled 64 MB to disk" },
  { id: "4", time: "00:00:15", signal: "skipped", text: "410 files skipped by min/max statistics" },
];

function Section({ id, title, bible, children }: { id: string; title: string; bible: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-12 scroll-mt-20">
      <div className="flex items-baseline gap-3 border-b border-border-subtle pb-2">
        <h2 id={`${id}-title`} className="type-h2 text-text-primary">
          {title}
        </h2>
        <span className="type-mono-s text-text-secondary">Visual Bible {bible}</span>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function DesignSystemGallery() {
  const [segment, setSegment] = useState<"clustered" | "random">("clustered");
  const [on, setOn] = useState(true);
  const [slider, setSlider] = useState(4);
  const [placed, setPlaced] = useState<string[]>(["c1"]);
  const [picked, setPicked] = useState<string | null>(null);
  const lesson = LESSON_INDEX[1];

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <header>
        <p className="type-overline text-text-secondary">Internal</p>
        <h1 className="mt-2 type-display text-text-primary">Platform components</h1>
        <p className="mt-3 max-w-[68ch] type-body-l text-text-secondary">
          Every reusable piece of the lesson platform, built from the Visual Bible tokens. Values here are samples; lessons supply real ones
          from their storyboards. Switch the theme in the top bar to check both systems.
        </p>
      </header>

      <Section id="brand" title="Brand" bible="Brand at a glance">
        <div className="flex flex-wrap items-center gap-8">
          <span className="flex items-center gap-3">
            <Mark size={48} />
            <Wordmark className="text-[24px] leading-8" />
          </span>
          <Mark size={24} />
          <Mark size={20} />
        </div>
      </Section>

      <Section id="color" title="Color tokens" bible="2, 13, 14">
        <div className="flex flex-col gap-5">
          {SWATCHES.map((g) => (
            <div key={g.group}>
              <h3 className="type-overline text-text-secondary">{g.group}</h3>
              <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
                {g.tokens.map((t) => (
                  <li key={t} className="overflow-hidden rounded-2 border border-border-default bg-surface-raised">
                    <span className="block h-12" style={{ background: `var(--${t})` }} />
                    <span className="block px-2 py-1.5 type-mono-xs text-text-secondary">--{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3 className="type-overline text-text-secondary">Step-kind tones (chrome only) · key palette</h3>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {STEP_KIND_ORDER.map((k) => (
                <StepKindChip key={k} kind={k} />
              ))}
              <span className="mx-2 h-6 w-px bg-border-default" />
              {Array.from({ length: 8 }, (_, i) => (
                <KeyTab key={i} index={i} />
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section id="type" title="Typography" bible="3">
        <ul className="flex flex-col gap-3">
          {TYPE.map((t) => (
            <li key={t} className="grid grid-cols-[96px_1fr] items-baseline gap-4">
              <span className="type-mono-xs text-text-secondary">{t}</span>
              <span className={`type-${t} truncate text-text-primary`}>
                {t.startsWith("mono") ? "part-00012.snappy.parquet · 12,480 rows · 128 MB" : t.startsWith("sign") ? "Ledger room · crate" : "See what Azure Databricks is actually doing"}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="controls" title="Buttons and controls" bible="4.3, 9.2 rows 8 and 18">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary</Button>
          <Button>Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="link">Text link</Button>
          <Button variant="primary" size="sm">
            Small
          </Button>
          <Button variant="primary" size="lg">
            Large
          </Button>
          <Button disabled>Disabled</Button>
          <IconButton icon={Play} label="Play" />
          <Kbd>⌘K</Kbd>
          <Kbd>Esc</Kbd>
        </div>
        <div className="mt-6 flex flex-wrap items-start gap-8">
          <ViewToggle />
          <div className="w-58">
            <Switch label="Ledger" checked={on} onChange={setOn} />
            <Slider label="Executors" value={slider} min={1} max={8} onChange={setSlider} format={(v) => `${v} × 4 cores`} />
          </div>
        </div>
      </Section>

      <Section id="badges" title="Badges and chips" bible="2.3–2.10, 6.3, 10.2, 12.5">
        <div className="flex flex-wrap items-center gap-3">
          {(["success", "warning", "danger", "info", "skipped"] as Signal[]).map((s) => (
            <SignalBadge key={s} signal={s} variant="fill" />
          ))}
          {(["success", "warning", "danger", "info", "skipped"] as Signal[]).map((s) => (
            <SignalBadge key={`${s}-t`} signal={s}>
              {s}
            </SignalBadge>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {LAYER_ORDER.map((l) => (
            <LayerBadge key={l} layer={l} />
          ))}
          <DifficultyBadge difficulty={TRACKS[1].difficulty} />
          <LiveBadge />
          <PhotonBadge />
          <GovernanceBadge>finance-analysts</GovernanceBadge>
          <RealNameChip kind="inspect">_delta_log</RealNameChip>
          <Stamp />
          <Stamp size="l">Track complete</Stamp>
        </div>
      </Section>

      <Section id="metrics" title="Metrics" bible="10.2, 10.3, 12.2">
        <div className="grid gap-8 lg:grid-cols-2">
          <FactsGrid dataset="Sample" facts={SAMPLE_FACTS} className="max-w-[394px]" />
          <FactoryLog events={SAMPLE_LOG} className="max-w-[394px]" />
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <FactsMini label="Files in yard" value="312" />
          <ProgressRing value={0} max={9} label="0 of 9" />
          <ProgressRing value={4} max={9} label="4 of 9" />
          <ProgressRing value={9} max={9} complete label="Complete" />
          <StatusRing status="not-started" visited={0} total={9} size={32} label="Not started" />
          <StatusRing status="in-progress" visited={4} total={9} size={32} label="4 of 9" />
          <StatusRing status="complete" visited={9} total={9} size={32} label="Complete" />
          <StatusRing status="in-progress" visited={4} total={9} size={16} label="4 of 9" />
          <CampusMeter complete={37} total={59} className="w-56" />
        </div>
      </Section>

      <Section id="cards" title="Cards" bible="10.1, 11.2–11.4, A.6–A.7">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-6">
            <PredictCard
              question="Sample: two writers and a reader hit the lake at once. What does the reader see?"
              options={[
                { id: "a", label: "A consistent table" },
                { id: "b", label: "A torn read" },
                { id: "c", label: "An error" },
              ]}
              correctId="b"
              reveal="Sample reveal text."
            />
            <InspectCard label="Open the receipt" onOpen={() => undefined} />
          </div>
          <div className="flex flex-col gap-6">
            <RecapCheckCard
              instruction="Sample: drop each name onto its object."
              chips={[
                { id: "c1", label: "Storage yard", objectId: "storage-yard" },
                { id: "c2", label: "Ledger", objectId: "ledger" },
                { id: "c3", label: "Security office", objectId: "security-office" },
              ]}
              placed={placed}
              pickedUp={picked}
              onPickUp={(id) => {
                setPicked(id);
                if (id) setPlaced((p) => (p.includes(id) ? p : [...p, id]));
              }}
            />
            <UpNextCard next={LESSON_INDEX[2]} related={[LESSON_INDEX[4]]} replayHref="/design-system" />
          </div>
          <div className="flex flex-col gap-6">
            {(["Note", "Tip", "Real name", "Watch for"] as const).map((title, i) => (
              <NoteCallout key={title} kind={STEP_KIND_ORDER[i]} title={title}>
                One or two short sentences in body-s.
              </NoteCallout>
            ))}
            <HoverCard
              objectId="crate"
              factoryName="Crate"
              realName="part-00012.snappy.parquet"
              description="Sample: a Parquet data file with its packing slip."
              metrics={[
                { label: "rows", value: "12,480" },
                { label: "size", value: "128 MB" },
              ]}
            />
            <Card>
              <p className="type-body text-text-primary">Plain card: surface/raised, e1, radius-3.</p>
            </Card>
          </div>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <LessonCard lesson={lesson} />
          <ul>
            <TrackRow track={TRACKS[1]} />
          </ul>
        </div>
      </Section>

      <Section id="scene" title="Scene overlays" bible="9.2, A.4">
        <div className="relative h-[420px] overflow-hidden rounded-4 border border-border-default">
          <SceneGround />
          <ZoneSign zone="Ledger room" slug="delta-log" className="absolute top-4 left-4" />
          <SimClock time="WED 02:04" timer="00:05" className="absolute top-[80px] left-4" />
          <div className="absolute top-4 left-1/2 -translate-x-1/2">
            <ViewToggle />
          </div>
          <FactsMini label="Version" value="v12" className="absolute top-4 right-4" />
          <Legend
            className="absolute bottom-4 left-4"
            focal={[
              { objectId: "crate", factoryName: "Crate", realName: "Parquet data file" },
              { objectId: "ledger", factoryName: "Ledger", realName: "_delta_log" },
            ]}
            context={[{ objectId: "storage-yard", factoryName: "Storage yard", realName: "ADLS Gen2" }]}
          />
          <ControlPanel className="absolute right-4 bottom-4">
            <ControlSegmented
              label="What-if · Packing"
              value={segment}
              onChange={setSegment}
              options={[
                { value: "clustered", label: "Clustered" },
                { value: "random", label: "Random" },
              ]}
            />
            <ControlTray label="Tray">
              {["crate", "envelope", "ledger-page"].map((id) => (
                <span key={id} className="flex size-8 items-center justify-center rounded-1 bg-surface-raised text-text-primary shadow-e1">
                  <ObjectGlyph id={id} size={16} />
                </span>
              ))}
            </ControlTray>
            <ShowMeLink onClick={() => undefined} />
          </ControlPanel>
        </div>
      </Section>
    </div>
  );
}
