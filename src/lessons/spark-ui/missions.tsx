"use client";

import { useEffect } from "react";
import { useSim } from "@/sim/context";
import type { Camera } from "@/sim/camera";
import { cn } from "@/lib/cn";
import { answerOf, isCorrect, MISSIONS, type MissionId, type UiPick } from "../repair-bay";
import { useSchedule } from "../ledger-room/hooks";
import { answerPick, wrongHint, zoomOf } from "./model";
import { useSpark } from "./store";
import { ST } from "./world";

/*
 * The mission flow shared by steps 2, 4, 5 and 6. A click on the monitor is checked with the kit's `isCorrect`; the right row zooms the camera to the stage or the task it names
 * (`zoomOf`), holds a moment, and flies back to the wall. Drilling (a job, then a stage) is never wrong; a wrong click says what that row shows. State lives in ./store.
 */

export interface MissionCtx {
  camera: Camera;
  reduced: boolean;
  schedule: (fn: () => void, ms: number) => void;
  ids: readonly MissionId[];
}

const HOLD = 2400;
/** One answered mission takes about this long (flight out, hold, flight back): what "Show me" waits between answers. */
export const MISSION_SPAN = 6000;

export function useMissionCtx(ids: readonly MissionId[]): MissionCtx {
  const { camera, reduced } = useSim();
  const schedule = useSchedule();
  return { camera, reduced, schedule, ids };
}

/** On Reset the camera comes back to the wall. */
export function useWallReset() {
  const { camera, player, reduced } = useSim();
  useEffect(() => player.subscribe((e) => e === "reset" && void camera.flyTo(ST, { reduced })), [player, camera, reduced]);
}

const pending = (ids: readonly MissionId[], done: readonly MissionId[]) => ids.find((id) => !done.includes(id));

/** Fly back to the wall and settle the monitor on the tab the next mission needs. */
export function backToWall(ctx: MissionCtx, after: { tab?: "stages" | "tasks"; stageId?: number } = {}) {
  const set = useSpark.getState().set;
  if (!useSpark.getState().zoom) return;
  set({ landed: false });
  void ctx.camera.flyTo(ST, { reduced: ctx.reduced }).then(() => set({ zoom: null, ...after }));
}

function win(ctx: MissionCtx, id: MissionId, p: UiPick) {
  const set = useSpark.getState().set;
  const done = [...useSpark.getState().done, id];
  const plan = zoomOf(id);
  const next = pending(ctx.ids, done);
  const nextTab = next ? MISSIONS.find((m) => m.id === next)?.tab : undefined;
  const after = nextTab === "tasks" || (!next && id === "slowest-stage") ? { tab: "tasks" as const, stageId: plan.stageId } : {};
  set({ done, pick: p, wrong: null, zoom: { mission: id, stageId: plan.stageId, task: plan.task }, landed: false });
  void ctx.camera.flyTo(plan.station, { reduced: ctx.reduced }).then(() => {
    set({ landed: true });
    ctx.schedule(() => backToWall(ctx, after), HOLD);
  });
}

/** A click on a row of the monitor. */
export function pickRow(ctx: MissionCtx, p: UiPick) {
  const s = useSpark.getState();
  if (s.zoom) return;
  const cur = pending(ctx.ids, s.done);
  if (cur && isCorrect(cur, p)) return win(ctx, cur, p);
  const wantsTasks = !cur || MISSIONS.find((m) => m.id === cur)?.tab === "tasks";
  if (p.tab === "jobs") return s.set({ tab: "stages", pick: p, wrong: null });
  if (p.tab === "stages" && wantsTasks) return s.set({ tab: "tasks", stageId: Number(p.row), pick: p, wrong: null });
  s.set({ pick: p, wrong: cur ? wrongHint(cur, p) : null });
}

/** "Show me": answer every mission still open, one after the other. */
export function playMissions(ctx: MissionCtx) {
  const s = useSpark.getState();
  const left = ctx.ids.filter((id) => !s.done.includes(id));
  left.forEach((id, k) => {
    ctx.schedule(() => {
      const a = answerOf(id);
      useSpark.getState().set({ tab: a.tab, stageId: a.stageId, wrong: null });
    }, k * MISSION_SPAN);
    ctx.schedule(() => pickRow(ctx, answerPick(id)), k * MISSION_SPAN + 700);
  });
}

/* ── The mission card of the panel ────────────────────────────────────────────────────────── */

export function MissionCard({ ids }: { ids: readonly MissionId[] }) {
  const done = useSpark((s) => s.done);
  const wrong = useSpark((s) => s.wrong);
  const cur = pending(ids, done);
  return (
    <div className="rounded-3 border border-border-subtle bg-surface-sunk p-3" aria-label="Missions">
      <p className="type-overline text-text-secondary">{ids.length > 1 ? "Missions" : "Mission"}</p>
      <ol className="mt-2 flex flex-col gap-2">
        {ids.map((id) => {
          const m = MISSIONS.find((x) => x.id === id) ?? MISSIONS[0];
          const found = done.includes(id);
          const on = id === cur;
          return (
            <li key={id} data-mission={id} data-state={found ? "done" : on ? "open" : "waiting"} className="flex flex-col gap-1">
              <p className={cn("type-body-s", found ? "text-success-text" : on ? "font-semibold text-text-primary" : "text-text-secondary")}>
                {found ? "✓ " : on ? "▶ " : "○ "}
                {m.prompt}
              </p>
              {found && <p className="type-body-s text-text-primary">{answerOf(id).explain}</p>}
              {on && <p className="type-mono-xs text-text-secondary">{m.hint}</p>}
              {on && wrong && (
                <p role="status" className="type-body-s text-warning-text">
                  ▲ {wrong}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
