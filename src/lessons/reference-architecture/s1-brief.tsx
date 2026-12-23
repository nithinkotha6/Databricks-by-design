"use client";

import { Callout } from "@/sim/primitives/plates";
import { Floor, WorldLine } from "@/sim/primitives/shapes";
import { Screen, World } from "@/sim/Stage";
import type { Footprint } from "@/sim/iso";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, parseLog, type PlateItem } from "../kit";
import { BRIEF, CAMPUS_SITES, siteAt, type SiteId } from "../campus-blueprint";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { RowsCard } from "./cards";
import { JOURNEYS, REQ_LABEL, roof, VIEW } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCampus } from "./store";

/* Step 1 · Setup: the brief. Five requirements; each one lights where it starts and where it must end on the empty lot. */

const grow = (f: Footprint, d: number): Footprint => ({ c0: f.c0 - d, c1: f.c1 + d, r0: f.r0 - d, r1: f.r1 + d, h: 0 });
const ring = (id: SiteId): Footprint => grow(CAMPUS_SITES[id], 0.6);

const END_DX: Partial<Record<SiteId, [number, number]>> = { pipeline: [-30, -50], powerbi: [-20, -50], jobs: [20, -20], governance: [-110, -50], observability: [-10, -60] };

function Scene() {
  const req = useCampus((s) => s.req);
  const j = req >= 0 ? JOURNEYS[req] : null;
  const items: PlateItem[] = j
    ? [
        ...(j.from ? [{ id: "from", at: roof(j.from), dx: 30, dy: -30, ring: "var(--info-text)", factory: [j.startText[0], j.startText[1]], technical: [j.startText[0], j.startText[1]] }] : []),
        ...j.to.map((id): PlateItem => ({ id: `to-${id}`, at: roof(id), dx: END_DX[id]?.[0] ?? 0, dy: END_DX[id]?.[1] ?? -50, ring: "var(--info-text)", factory: [j.endText[0], j.endText[1]], technical: [j.endText[0], j.endText[1]] })),
      ]
    : [{ id: "hint", at: [CAMPUS_SITES.adls.c0 + 9, CAMPUS_SITES.adls.r0 + 9, 0], dx: -80, dy: -20, factory: ["THE LOT IS EMPTY", "DASHED OUTLINES = PLANNED"], technical: ["Nothing built yet", "dashed outlines = planned sites"] }];
  return (
    <>
      <World>
        {j?.from && <Floor f={ring(j.from)} stroke="var(--info-fill)" strokeWidth={3} />}
        {j?.to.map((id) => (
          <Floor key={id} f={ring(id)} stroke="var(--info-fill)" strokeWidth={3} />
        ))}
        {j?.from &&
          j.to.map((id) => {
            const [c0, r0] = siteAt(j.from as SiteId);
            const [c1, r1] = siteAt(id);
            return <WorldLine key={id} points={[[c0, r0, 0.2], [c1, r1, 0.2]]} stroke="var(--info-fill)" width={2} dash="8 6" />;
          })}
      </World>
      <AnchoredPlates station={VIEW.all} items={items} />
      <Screen>
        <Callout rect={[40, 560, 400, 735]}>
          <RowsCard
            title={req >= 0 ? `REQUIREMENT ${req + 1} OF ${BRIEF.length}` : "THE BRIEF"}
            rows={
              req >= 0
                ? [{ factory: BRIEF[req].brief, technical: `${BRIEF[req].label}: ${BRIEF[req].brief}` }]
                : [{ factory: "Five requirements, listed in the panel. Press Next requirement to see where each one starts and ends.", technical: "5 requirements: SQL Server CDC, IoT events, Power BI, ready by 8 a.m., auditors" }]
            }
          />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const req = useCampus((s) => s.req);
  const schedule = useSchedule();
  const next = () => useCampus.getState().set({ req: (useCampus.getState().req + 1) % BRIEF.length });
  const showMe = () => BRIEF.forEach((_, i) => schedule(() => useCampus.getState().set({ req: i }), i * 1400));
  return (
    <>
      <MiniOverlay label="Requirement" value={req >= 0 ? `${req + 1} of ${BRIEF.length}: ${REQ_LABEL[BRIEF[req].id]}` : `${BRIEF.length} to build for`} />
      <ControlsOverlay>
        <ControlButton onClick={next}>{req < 0 ? "Next requirement" : `Next requirement (${req + 1}/${BRIEF.length})`}</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const req = useCampus((s) => s.req);
  const j = req >= 0 ? BRIEF[req] : null;
  const facts: Fact[] = [
    { id: "req", label: "Requirement in view", value: j ? j.label : "none yet", sub: j ? j.brief : "press Next requirement", live: !j },
    { id: "built", label: "Components standing", value: "0/13", sub: "the lot is empty" },
    { id: "sources", label: "Sources outside the campus", value: "3", sub: "SQL Server, partner files, IoT plant (illustrative)" },
    { id: "steps", label: "Steps to build it", value: "6", sub: "store, ingest, transform, serve, run, govern" },
  ];
  const log = ["● An empty lot, three sources outside it", ...(j ? [`● Requirement ${req + 1}: ${j.label}`] : [])].map((line, i) => ({ id: `s1-${i}`, ...parseLog(line) }));
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: VIEW.all,
  zone: "The lot",
  script: {
    duration: 1500,
    speeds: [1, 2],
    beats: [
      { id: "lot", label: "The lot", at: 0 },
      { id: "brief", label: "The brief", at: 800 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["source-depot", "foreign-building", "landing-lot", "report-screen"]), context: [] },
  realNames: REAL_NAMES[1],
};
