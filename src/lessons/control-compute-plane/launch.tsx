"use client";

import { motion, useTransform } from "framer-motion";
import { usePassed, useSim, useT } from "@/sim/context";
import { project, type Station } from "@/sim/iso";
import { Floor } from "@/sim/primitives/shapes";
import { Crew, ClusterOutline, LAND, landTotal } from "@/sim/primitives/compute";
import { Screen } from "@/sim/Stage";
import { AnchoredPlates } from "../kit";
import { Dots, IpRack, QuotaGauge } from "./parts";
import { T, VCPU_PER_NODE, readyAt, type Plan } from "./model";
import { platesLaunch } from "./plates";
import { BOOTH, CONTAINER_RACK, GAUGE, HALL_OUTLINE, HOST_RACK, RACK_SLOTS, RELAY, SHOWN, VMS, WORKERS, centre } from "./world";

/*
 * The cluster launch, shared by steps 4, 5 (classic) and 7. Everything is a function of the playhead and the `Plan` (model.ts): the control plane's relay dots, one VM request
 * per node (the quota dial rises, one slot in each subnet rack is taken), then, if every node was granted, the runtime boots (the hall's outline draws on under a progress ring),
 * the driver lands, the workers land and register with it. If a node is refused, the launch stops there and the VMs already granted are released.
 */

/** How far the launch has got, from the playhead. All hooks run unconditionally; the counts are gated by the plan afterwards. */
export function useLaunch(plan: Plan, idle = false) {
  const asked = usePassed(Array.from({ length: plan.nodes }, (_, k) => plan.at(k)));
  const ips = usePassed(Array.from({ length: plan.nodes }, (_, k) => plan.at(k) + 100));
  const failed = usePassed([plan.failAt ?? Infinity]) > 0;
  const released = usePassed([plan.failAt === undefined ? Infinity : plan.failAt + 1100]) > 0;
  const phase = usePassed([T.boot, T.bootEnd, T.driver, readyAt(plan.workers)]);
  const live = !idle;
  const ok = live && plan.cause === "ok";
  const vms = live && !released ? Math.min(asked, plan.grant) : 0;
  return {
    asked: live ? asked : 0,
    vms,
    ips: live && !released ? Math.min(ips, plan.grant) : 0,
    failed: live && failed,
    released: live && released,
    /** vCPUs asked for over the quota (a refused request still counts: that is what trips the limit). */
    ratio: live && !released ? (asked * VCPU_PER_NODE) / plan.quota : 0,
    booting: ok && phase >= 1,
    booted: ok && phase >= 2,
    driver: ok && phase >= 3,
    ready: ok && phase >= 4,
  };
}

export type LaunchState = ReturnType<typeof useLaunch>;

/** The world layer of a launch: quota dial, both racks, VM requests, relay dots, outline, crew, registration. */
export function LaunchWorld({ plan, idle = false }: { plan: Plan; idle?: boolean }) {
  const t = useT();
  const L = useLaunch(plan, idle);
  const shown = Math.min(plan.workers, SHOWN);
  const total = landTotal(shown);
  const e = useTransform(t, [T.driver, T.driver + total], [0, total], { clamp: true });
  const outlineK = useTransform(t, [T.boot, T.boot + 900], [0, 1], { clamp: true });
  const ok = plan.cause === "ok" && !idle;
  const refusedVm = L.failed && !L.released && plan.grant < VMS.length ? VMS[plan.grant] : undefined;
  const subnetFull = plan.cause === "subnet" && L.failed && !L.released;
  const slots = Math.min(plan.usable, RACK_SLOTS);
  const back = [...RELAY].reverse();
  return (
    <>
      <QuotaGauge f={GAUGE} ratio={L.ratio} />
      <IpRack
        f={HOST_RACK}
        lit={L.ips}
        slots={slots}
        refused={subnetFull ? plan.grant : undefined}
        exhausted={subnetFull}
        hover={{ factory: "HOST SUBNET", real: "Host (public) subnet IPs", description: "Each node takes one IP here", metrics: [`${L.ips} of ${plan.usable} taken`] }}
      />
      {VMS.slice(0, Math.min(L.vms, VMS.length)).map((f, k) => (
        <Floor key={k} f={f} fill="color-mix(in srgb, var(--info-fill) 14%, transparent)" stroke="var(--info-text)" dash="4 3" strokeWidth={1.5} />
      ))}
      {refusedVm && <Floor f={refusedVm} fill="url(#lf-hazard)" stroke="var(--danger-text)" strokeWidth={1.5} />}
      {ok && <ClusterOutline f={HALL_OUTLINE} k={outlineK} solid={L.ready} />}
      {ok && <Crew key={shown} e={e} booth={BOOTH} stations={WORKERS.slice(0, shown)} ready={L.ready} />}
      <IpRack
        f={CONTAINER_RACK}
        lit={L.ips}
        slots={slots}
        refused={subnetFull ? plan.grant : undefined}
        exhausted={subnetFull}
        hover={{ factory: "CONTAINER SUBNET", real: "Container (private) subnet IPs", description: "Each node takes one IP here too", metrics: [`${L.ips} of ${plan.usable} taken`] }}
      />
      {!idle && <Dots path={RELAY} from={T.request} />}
      {ok && <Dots path={back} from={T.boot + 300} />}
      {ok &&
        WORKERS.slice(0, shown).map((w, i) => (
          <Dots key={i} path={[centre(w), centre(BOOTH)]} from={T.driver + LAND.booth + LAND.gap * i + LAND.ws} n={1} dur={500} color="var(--success-fill)" />
        ))}
    </>
  );
}

/** The boot ring above the hall while the runtime boots (frame space, so it rides at the hall's resting position). */
export function BootRing({ plan }: { plan: Plan }) {
  const t = useT();
  const { station } = useSim();
  const [cx, cy] = project(station, centre(HALL_OUTLINE)[0], centre(HALL_OUTLINE)[1], 1.2);
  const k = useTransform(t, [T.boot, T.bootEnd], [0, 1], { clamp: true });
  const opacity = useTransform(t, (v): number => (v >= T.boot && v < T.bootEnd && plan.cause === "ok" ? 1 : 0));
  return (
    <motion.g style={{ opacity }} pointerEvents="none">
      <circle cx={cx} cy={cy} r={16} fill="var(--surface-raised)" fillOpacity={0.85} stroke="var(--border-default)" strokeWidth={3} />
      <motion.circle cx={cx} cy={cy} r={16} fill="none" stroke="var(--ink)" strokeWidth={3} transform={`rotate(-90 ${cx} ${cy})`} style={{ pathLength: k }} />
    </motion.g>
  );
}

/** Frame-space layer of a launch: just the boot ring. */
export function LaunchScreen({ plan }: { plan: Plan }) {
  return (
    <Screen>
      <BootRing plan={plan} />
    </Screen>
  );
}

/** The launch's label plates: the quota dial, both racks, and what the cluster is doing now. */
export function LaunchPlates({ plan, station }: { plan: Plan; station: Station }) {
  const L = useLaunch(plan);
  const items = platesLaunch({
    vcpu: Math.round(L.ratio * plan.quota),
    quota: plan.quota,
    ips: L.ips,
    usable: plan.usable,
    nodes: plan.nodes,
    workers: plan.workers,
    shown: Math.min(plan.workers, SHOWN),
    booting: L.booting,
    driver: L.driver,
    ready: L.ready,
    failed: L.failed,
    cause: plan.cause,
  });
  return <AnchoredPlates station={station} items={items} />;
}
