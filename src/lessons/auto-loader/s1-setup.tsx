"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { LANDING, STATIONS, at, slotAt, usePassedEach } from "../receiving-docks";
import { NEW_DROPS } from "./model";
import { Arrival, History } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";

/* Step 1 · Setup — a folder keeps filling; which files are new? A file does not say. */

const ST = STATIONS.yard;
const T = { drive: 400, land: [3000, 3500, 4000], ask: 4600, verdict: 6200, end: 8000 } as const;

function Scene() {
  const [asked, verdict] = usePassedEach([T.ask, T.verdict]);
  const [nc, nr] = slotAt(NEW_DROPS[1].lane, NEW_DROPS[1].slot);
  const items: PlateItem[] = [
    { id: "zone", at: at("yard", 0.4, 0.2, 0), dx: 40, dy: -52, factory: ["LANDING ZONE", "ILLUSTRATIVE SCENARIO"], technical: [LANDING.folder, "Qlik Replicate writes change files"] },
    ...(asked && !verdict ? [{ id: "q", at: at("yard", 8, 18.5, 0), dx: -70, dy: 20, ring: "var(--info-text)", factory: ["WHICH ARE NEW?", "THE FOLDER DOES NOT SAY"], technical: ["no flag on a file", "drawn small: millions in a real folder"] } satisfies PlateItem] : []),
    ...(verdict
      ? [
          { id: "old", at: at("yard", 6, 9.2, 0), dx: -30, dy: 34, ring: "var(--success-text)", factory: ["ALREADY LOADED"], technical: ["ingested by an earlier run"] },
          { id: "new", at: [nc, nr, 0.9] as const, dx: 22, dy: -34, ring: "var(--info-text)", factory: ["NEW: 3 FILES"], technical: ["not loaded yet"] },
        ]
      : []),
  ];
  return (
    <>
      <World>
        {verdict && <History checked hover={false} />}
        {NEW_DROPS.map((d, i) => (
          <Arrival key={d.file.id} drop={d} from={d.lane === 1 ? "B" : "A"} t0={T.drive + i * 500} t1={T.land[i]} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const [verdict] = usePassedEach([T.verdict]);
  return (
    <>
      <MiniOverlay label="New files" value={verdict ? "3 of millions" : "?"} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Deliver again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const [landed, , verdict] = usePassedEach([T.land[2], T.ask, T.verdict]);
  const facts: Fact[] = [
    { id: "folder", label: "Files in the folder", value: "Millions", sub: "drawn small · illustrative" },
    { id: "new", label: "New files", value: verdict ? 3 : landed ? "?" : "…", sub: verdict ? "no flag told us: the answer is shown" : "a file does not say", live: !verdict },
    { id: "need", label: "What the job needs", value: "2 things", sub: "discover new files · remember loaded ones" },
    { id: "key", label: "Source", value: "cloudFiles", sub: "Auto Loader, a streaming source" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[T.drive, T.land[2], T.ask, T.verdict]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Landing",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "folder", label: "A folder", at: 0 },
      { id: "carts", label: "Deliveries", at: T.drive },
      { id: "ask", label: "Which are new?", at: T.ask },
      { id: "verdict", label: "The answer", at: T.verdict },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["landing-lot", "crate", "delivery-cart", "source-depot"]), context: [] },
  realNames: REAL_NAMES[1],
};
