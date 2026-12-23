"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import { cn } from "@/lib/cn";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { at, DATA, PlanText, QueryPuck, shortDetail, STATIONS, STOP } from "../query-engine";
import { Mover } from "../spark-floor";
import { countOf, ERROR, nodesOf, ROOM_OF, SECTION, SECTION_LABEL, SECTIONS, SPARK, type SectionName } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useQuery } from "./store";

/* Step 7 · Inspect: all four sections of the real EXPLAIN EXTENDED in the drawer; the section picked lights its room in the office. */

const ST = STATIONS.inspect;
const T = { end: 1800, inspect: 900 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

interface Tag {
  anchor: [number, number, number];
  dx: number;
  dy: number;
  factory: string;
  technical: string[];
}

/** One plate per section, on its room. Back-row rooms hang the plate above their wall, front-row rooms below. */
const TAGS: Record<SectionName, Tag> = {
  parsed: { anchor: at("parser", 0, 6, 0), dx: -130, dy: -8, factory: "PLAN 1 · WRITTEN UP", technical: ["Parsed Logical Plan"] },
  analyzed: { anchor: at("analyzer", 3.5, 0, 1.3), dx: -50, dy: -14, factory: "PLAN 2 · CHECKED", technical: ["Analyzed Logical Plan"] },
  optimized: { anchor: at("optimizer", 3.5, 0, 1.3), dx: -50, dy: -14, factory: "PLAN 3 · RE-ENGINEERED", technical: ["Optimized Logical Plan"] },
  physical: { anchor: at("planner", 3.5, 6, 0), dx: -50, dy: 36, factory: "PLAN 4 · ROUTING SHEET", technical: ["Physical Plan"] },
};

function Scene() {
  const section = useQuery((s) => s.section);
  const line = useQuery((s) => s.line);
  const picked = line ? nodesOf(section).find((n) => n.id === line) : undefined;
  const items: PlateItem[] = [
    ...SECTIONS.map((s): PlateItem => ({ id: s, at: TAGS[s].anchor, dx: TAGS[s].dx, dy: TAGS[s].dy, ring: s === section ? "var(--focus-ring)" : undefined, factory: [TAGS[s].factory], technical: TAGS[s].technical })),
    ...(picked
      ? [{ id: "line", at: STOP[ROOM_OF[section]], dx: 22, dy: 46, ring: "var(--focus-ring)", factory: [picked.op.toUpperCase()], technical: [picked.op, shortDetail(picked.detail, 26)] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <Mover path={[STOP.desk]} t0={0} t1={1} showBefore>
          <QueryPuck />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const CAPTION = `Captured from a real run of open-source Apache Spark ${SPARK} on a small local copy of the orders schema (${DATA.files} Parquet files, ${DATA.rows.toLocaleString("en-US")} rows). Databricks prints more detail. Pick a line to find its room.`;

/** The section picker inside the drawer (the control panel is under the open drawer). */
function Picker({ section, onPick }: { section: SectionName; onPick: (s: SectionName) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Section shown">
      <span className="mr-1 type-overline text-text-secondary">Section</span>
      {SECTIONS.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={s === section}
          onClick={() => onPick(s)}
          className={cn("h-7 rounded-2 border px-2 type-label", s === section ? "border-info bg-info-tint text-info-text" : "border-border-default bg-surface-raised text-text-primary hover:bg-surface-hover")}
        >
          {SECTION_LABEL[s]}
        </button>
      ))}
    </div>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const section = useQuery((s) => s.section);
  const line = useQuery((s) => s.line);
  const set = useQuery((s) => s.set);
  const showMe = () => {
    open();
    SECTIONS.forEach((s, i) => schedule(() => set({ section: s, line: null }), i * 1800));
  };
  return (
    <>
      <MiniOverlay label="EXPLAIN EXTENDED" value="4 sections · 0 tasks" />
      <ControlsOverlay>
        <ControlSegmented<SectionName>
          label="Section"
          value={section}
          onChange={(v) => set({ section: v, line: null })}
          options={SECTIONS.map((s) => ({ value: s, label: SECTION_LABEL[s] }))}
        />
        <ControlButton onClick={open}>Open EXPLAIN</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="EXPLAIN EXTENDED"
        tabs={[
          {
            id: "explain",
            label: "EXPLAIN EXTENDED",
            content: (
              <div className="flex h-full min-h-0 flex-col gap-2">
                <Picker section={section} onPick={(s) => set({ section: s, line: null })} />
                <PlanText
                  className="min-h-0 flex-1"
                  phases={SECTIONS.map((s) => SECTION[s])}
                  phase={section}
                  lines={[1, 1]}
                  selected={line}
                  onSelect={(id, ph) => set({ line: id, section: ph as SectionName })}
                  caption={CAPTION}
                  label="EXPLAIN EXTENDED output"
                />
              </div>
            ),
          },
          {
            id: "typo",
            label: "The typo",
            content: <PlanText text={ERROR.planText} root={ERROR.root} caption={`${ERROR.headline} (from step 3: the real AnalysisException)`} label="AnalysisException" />,
          },
        ]}
      />
    </>
  );
}

function Panel() {
  const section = useQuery((s) => s.section);
  const line = useQuery((s) => s.line);
  const picked = line ? nodesOf(section).find((n) => n.id === line) : undefined;
  const facts: Fact[] = [
    { id: "section", label: "Section shown", value: `${SECTION_LABEL[section]} plan`, sub: `${countOf(section)} operator lines` },
    { id: "all", label: "Plans printed", value: 4, sub: "one query, four sections" },
    { id: "line", label: "Line picked", value: picked ? picked.op : "none yet", sub: picked ? `in the ${SECTION_LABEL[section].toLowerCase()} plan` : "click a line in the text" },
    { id: "tasks", label: "Tasks run", value: 0, sub: "EXPLAIN plans the query, it does not run it" },
  ];
  const extra = picked ? [learnerEvent("line", "info", `● Picked ${picked.op} in the ${SECTION_LABEL[section].toLowerCase()} plan`)] : [];
  return <MigPanel specs={PANELS} n={7} facts={facts} times={[0, T.inspect]} extra={extra} action={<InspectCard label="Open EXPLAIN" onOpen={open} />} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "EXPLAIN",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "planned", label: "Planned", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["plan-card", "question-card", "campus-directory", "rule-card", "query-token"]), context: [] },
  realNames: REAL_NAMES[7],
};
