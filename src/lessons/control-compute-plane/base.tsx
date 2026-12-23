"use client";

import { depth } from "@/sim/iso";
import { Floor } from "@/sim/primitives/shapes";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Dim } from "@/sim/primitives/yard";
import { Cabinet, HeadOffice, IpRack, LotYard, QuotaGauge, RelayLine, RestingBots, SubscriptionFence, TurnkeyHall } from "./parts";
import { useCcp } from "./store";
import { ADLS, CONTAINER_RACK, DATABRICKS, FENCE, GAUGE, HALL, HEAD, HOST_RACK, MANAGED, RELAY, SERVICES, TO_HALL, VNET, WS_STORAGE, cabinet } from "./world";

/*
 * The base world, drawn once under every step (it never remounts, so nothing blinks as the camera flies). It holds everything that does not move with the playhead:
 * both floors, the fence, the head office, the turnkey hall, the yards. Each step's Scene draws what moves (cabinets that light, the VMs and IP slots of a launch,
 * the bots that hop). Groups a step is not about recede to 40% saturation (Visual Bible 2.11).
 */

type Group = "control" | "hall" | "sub";
const ALL: Group[] = ["control", "hall", "sub"];

/** Steps whose Scene draws the racks itself (they fill as nodes take addresses), the cabinets (they light), or the hall's bots (they hop). */
const SCENE_RACKS = (n: number) => n === 4 || n === 5 || n === 7;

export function Base({ n }: { n: number }) {
  const focus = useCcp((s) => s.focus);
  const look = useCcp((s) => s.look);
  const storage = useCcp((s) => s.storage);
  const focal: Group[] =
    n === 1 ? (focus === "all" ? ALL : focus === "control" ? ["control"] : focus === "classic" ? ["sub"] : ["hall"]) : n === 2 ? ["control"] : n === 3 || n === 6 ? ["sub"] : n === 4 || n === 7 ? ["control", "sub"] : ALL;
  const dim = (g: Group) => !focal.includes(g);
  const showRelay = n !== 2 && n !== 6;

  const items: Array<{ key: string; depth: number; el: React.ReactNode }> = [
    { key: "head", depth: depth(HEAD), el: <Dim on={dim("control")}><HeadOffice f={HEAD} /></Dim> },
    { key: "hall", depth: depth(HALL), el: <Dim on={dim("hall")}><TurnkeyHall bots={n === 5 ? undefined : <RestingBots />} /></Dim> },
    { key: "ws-storage", depth: depth(WS_STORAGE), el: <Dim on={dim("sub")}><LotYard f={WS_STORAGE} kind="workspace" /></Dim> },
    { key: "adls", depth: depth(ADLS), el: <Dim on={dim("sub")}><LotYard f={ADLS} kind="adls" /></Dim> },
  ];
  if (n !== 2) SERVICES.forEach((s, i) => items.push({ key: s.id, depth: depth(cabinet(i)), el: <Dim on={dim("control")}><Cabinet i={i} /></Dim> }));
  if (!SCENE_RACKS(n)) {
    items.push({ key: "gauge", depth: depth(GAUGE), el: <Dim on={dim("sub")}><QuotaGauge f={GAUGE} ratio={0} /></Dim> });
    items.push({
      key: "host-rack",
      depth: depth(HOST_RACK),
      el: <Dim on={dim("sub")}><IpRack f={HOST_RACK} lit={0} hover={{ factory: "HOST SUBNET", real: "Host (public) subnet IPs", description: "Each node takes one IP here" }} /></Dim>,
    });
    items.push({
      key: "container-rack",
      depth: depth(CONTAINER_RACK),
      el: <Dim on={dim("sub")}><IpRack f={CONTAINER_RACK} lit={0} hover={{ factory: "CONTAINER SUBNET", real: "Container (private) subnet IPs", description: "Each node takes one IP here too" }} /></Dim>,
    });
  }
  items.sort((a, b) => a.depth - b.depth);

  return (
    <g>
      <Dim on={dim("control")}>
        <Floor f={DATABRICKS} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" strokeWidth={1.25} />
      </Dim>
      <Dim on={dim("sub")}>
        <Hoverable info={{ objectId: "campus-fence", factory: "FENCE", real: "Your Azure subscription and VNet (classic compute plane)", description: "Everything inside is yours" }}>
          <Floor f={FENCE} fill="color-mix(in srgb, var(--mat-machine-base) 5%, transparent)" />
        </Hoverable>
        <Floor f={VNET} fill="color-mix(in srgb, var(--info-fill) 9%, transparent)" stroke={n === 3 && look === "network" ? "var(--ink)" : "var(--scene-lane)"} strokeWidth={n === 3 && look === "network" ? 2.5 : 1.25} dash={n === 3 && look === "network" ? undefined : "6 4"} />
        <Floor f={MANAGED} fill="color-mix(in srgb, var(--mat-machine-base) 8%, transparent)" stroke={n === 3 && look === "groups" ? "var(--ink)" : "var(--scene-lane)"} strokeWidth={n === 3 && look === "groups" ? 2.5 : 1.25} dash={n === 3 && look === "groups" ? undefined : "6 4"} />
        {n === 6 && storage === "adls" && <Floor f={ADLS} stroke="var(--ink)" strokeWidth={2.5} />}
        {n === 6 && storage === "workspace" && <Floor f={WS_STORAGE} stroke="var(--ink)" strokeWidth={2.5} />}
        <SubscriptionFence />
      </Dim>
      {showRelay && (
        <Dim on={dim("control") && dim("sub")}>
          <RelayLine path={RELAY} />
        </Dim>
      )}
      {(n === 1 || n === 5) && (
        <Dim on={dim("control") && dim("hall")}>
          <RelayLine path={TO_HALL} />
        </Dim>
      )}
      {items.map((i) => (
        <g key={i.key}>{i.el}</g>
      ))}
    </g>
  );
}
