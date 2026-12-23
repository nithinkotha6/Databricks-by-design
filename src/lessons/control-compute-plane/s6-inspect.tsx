"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { cn } from "@/lib/cn";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { STORAGE } from "../security-office/estate";
import { STORAGE_ROWS, type StorageId } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { plates6 } from "./plates";
import { useCcp } from "./store";
import { STATIONS, raised } from "./world";

/* Step 6 · Inspect: where the data lives. The two storage accounts in your subscription: contosolake (your data) and the workspace storage account (workspace system data). Rows are from the docs and the Contoso estate. */

const ST = raised(STATIONS.subscription);
const T = { end: 1800, inspect: 900 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const NOTE = "Rows from the Azure Databricks docs and the Contoso estate. The workspace storage account's name is generated, so it is not shown.";
const SHORT: Record<StorageId, string> = { adls: "contosolake", workspace: "Workspace storage" };

function Accounts({ row, onRow }: { row: StorageId | null; onRow: (id: StorageId | null) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">{NOTE}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left type-mono-xs">
          <thead>
            <tr>
              {["Account", "Lives in", "Holds", "Controlled by"].map((h) => (
                <th key={h} className="whitespace-nowrap border-b border-border-default px-2 py-1 font-semibold text-text-secondary">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="listbox" aria-label="Storage accounts">
            {STORAGE_ROWS.map((r) => (
              <tr
                key={r.id}
                role="option"
                aria-selected={row === r.id}
                tabIndex={0}
                onClick={() => onRow(row === r.id ? null : r.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onRow(row === r.id ? null : r.id);
                  }
                }}
                className={cn("cursor-pointer align-top hover:bg-surface-hover", row === r.id && "bg-surface-hover outline outline-1 outline-focus-ring")}
              >
                <td className="border-b border-border-subtle px-2 py-1.5 text-text-primary">{r.account}</td>
                <td className="border-b border-border-subtle px-2 py-1.5 text-text-primary">{r.lives}</td>
                <td className="border-b border-border-subtle px-2 py-1.5 text-text-primary">
                  <ul className="flex flex-col gap-1">
                    {r.holds.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </td>
                <td className="border-b border-border-subtle px-2 py-1.5 text-text-primary">{r.controlled}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="type-body-s text-text-secondary">{row ? `${STORAGE_ROWS.find((r) => r.id === row)?.account}: ${row === "adls" ? "the table files stay here whichever plane runs the work." : "Databricks needs it to run the workspace: do not delete or modify it."}` : "Pick a row to light its yard."}</p>
    </div>
  );
}

function Paths() {
  return (
    <div className="flex flex-col gap-2">
      <p className="type-mono-xs text-text-secondary">Paths in the Contoso estate (names illustrative): one account, three places Unity Catalog knows about.</p>
      <dl className="flex flex-col gap-1.5">
        {[
          ["External location landing_zone", STORAGE.externalLocations[0].url],
          ["External location legacy_lake", STORAGE.externalLocations[1].url],
          ["Managed storage for catalog contoso", STORAGE.managedRoot],
        ].map(([k, v]) => (
          <div key={k} className="flex flex-col gap-0.5">
            <dt className="type-body-s text-text-secondary">{k}</dt>
            <dd className="font-mono type-mono-xs text-text-primary">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Scene() {
  const storage = useCcp((s) => s.storage);
  return (
    <>
      <World>{null}</World>
      <AnchoredPlates station={ST} items={plates6(storage)} />
    </>
  );
}

function Overlays() {
  const storage = useCcp((s) => s.storage);
  const set = useCcp((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    open();
    (["adls", "workspace"] as StorageId[]).forEach((id, i) => schedule(() => set({ storage: id }), 600 + i * 1800));
  };
  return (
    <>
      <MiniOverlay label="Storage view" value={storage ? SHORT[storage] : "Two accounts"} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="Storage account"
          value={storage ?? "none"}
          onChange={(v) => set({ storage: v === "none" ? null : (v as StorageId) })}
          options={[
            { value: "none", label: "Both" },
            { value: "adls", label: "Your ADLS" },
            { value: "workspace", label: "Workspace" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="Where the data lives"
        tabs={[
          { id: "accounts", label: "Storage accounts", content: <Accounts row={storage} onRow={(id) => set({ storage: id })} /> },
          { id: "paths", label: "Paths", content: <Paths /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const storage = useCcp((s) => s.storage);
  const set = useCcp((s) => s.set);
  const facts: Fact[] = [
    { id: "accounts", label: "Storage accounts", value: 2, sub: "both in your subscription" },
    { id: "data", label: "Your data lives in", value: "contosolake", sub: "ADLS Gen2 · your resource group" },
    { id: "system", label: "Workspace system data", value: "Workspace storage", sub: "managed resource group · Databricks manages it" },
    { id: "pick", label: "Row picked", value: storage ? SHORT[storage] : "none", sub: storage ? STORAGE_ROWS.find((r) => r.id === storage)?.lives : "pick one in the table" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● Two storage accounts, both in your subscription" },
    { at: 500, line: "● contosolake: your data" },
    { at: T.inspect, line: "✓ Workspace storage account: system data, managed by Databricks" },
  ]);
  const openView = () => {
    open();
    set({ storage: storage ?? "adls" });
  };
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<InspectCard label="Open the storage view" onOpen={openView} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Storage",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "accounts", label: "Accounts", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "campus-fence"]), context: [] },
  realNames: REAL_NAMES[6],
};
