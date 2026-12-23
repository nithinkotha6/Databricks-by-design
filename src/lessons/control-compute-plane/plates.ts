import type { PlateItem } from "../kit";
import type { ServiceId } from "./world";

/*
 * Lesson 01.03 label plates. Anchors are world points (c, r, h); `dx` and `dy` place each plate from its anchor at the step's resting station (plates are only valid there).
 * Plates hug their text, and Technical text is longer than Factory text, so each one is kept short and the ones shown together are kept apart.
 */

type Focus = "all" | "control" | "classic" | "serverless";

export const plates1 = (focus: Focus): PlateItem[] => {
  const all: PlateItem[] = [
    { id: "control", at: [2.6, 2.8, 2.3], dx: -70, dy: -44, factory: ["HEAD OFFICE", "CONTROL PLANE"], technical: ["Control plane", "Databricks account"] },
    { id: "serverless", at: [10.4, 6.8, 2.1], dx: 24, dy: -44, factory: ["TURNKEY HALL", "SERVERLESS PLANE"], technical: ["Serverless compute plane", "Databricks account"] },
    { id: "classic", at: [22.5, 0, 0.5], dx: -90, dy: -36, factory: ["YOUR FENCE", "CLASSIC PLANE"], technical: ["Classic compute plane", "Your subscription"] },
    { id: "adls", at: [28.5, 10.4, 0.9], dx: -210, dy: 60, factory: ["YOUR STORAGE", "contosolake"], technical: ["ADLS Gen2 account", "contosolake"] },
  ];
  return focus === "all" ? all : all.filter((p) => p.id === focus || (focus === "classic" && p.id === "adls"));
};

/** The service the request is at now: one plate follows the request along the cabinets. */
export const plates2 = (id: ServiceId | null, i: number): PlateItem[] => {
  if (!id) return [];
  const names: Record<ServiceId, { factory: string[]; technical: string[] }> = {
    web: { factory: ["WEB APP"], technical: ["Web application", "the UI"] },
    api: { factory: ["APIS"], technical: ["REST APIs", "tools and scripts"] },
    sched: { factory: ["JOB SCHEDULER"], technical: ["Job scheduler", "starts jobs on time"] },
    mgr: { factory: ["CLUSTER MANAGER"], technical: ["Cluster manager", "asks Azure for VMs"] },
    uc: { factory: ["UNITY CATALOG"], technical: ["Unity Catalog", "tables and permissions"] },
  };
  return [{ id, at: [1.3 + i * 1.4, 6.1, 0.9], dx: -50, dy: 66, ring: "var(--focus-ring)", ...names[id] }];
};

export const plates3 = (look: "network" | "groups" | "connection"): PlateItem[] => {
  if (look === "network") {
    return [
      { id: "fence", at: [22.5, 0, 0.5], dx: -60, dy: -72, factory: ["YOUR SUBSCRIPTION"], technical: ["Azure subscription"] },
      { id: "vnet", at: [15.1, 4.4, 0], dx: -150, dy: -24, factory: ["YOUR VNET"], technical: ["Virtual network"] },
      { id: "host", at: [22, 1.4, 0.5], dx: -30, dy: -40, factory: ["HOST SUBNET", "PUBLIC · /26 OR LARGER"], technical: ["Host subnet", "/26 or larger"] },
      { id: "container", at: [20.3, 7.8, 0.5], dx: -60, dy: 62, factory: ["CONTAINER SUBNET", "PRIVATE · /26 OR LARGER"], technical: ["Container subnet", "/26 or larger"] },
    ];
  }
  if (look === "groups") {
    return [
      { id: "managed", at: [20, 6.9, 0], dx: -90, dy: 64, factory: ["MANAGED RESOURCE GROUP", "VMS, DISKS, NICS"], technical: ["Managed resource group", "VMs, disks, network cards"] },
      { id: "wss", at: [28.5, 2.9, 0.6], dx: -40, dy: -50, factory: ["WORKSPACE STORAGE", "DATABRICKS MANAGES IT"], technical: ["Workspace storage account", "system data"] },
    ];
  }
  return [{ id: "relay", at: [14.5, 2.8, 0.3], dx: 14, dy: -44, factory: ["RELAY", "CLUSTERS DIAL OUT"], technical: ["Secure cluster connectivity", "outbound, port 443"] }];
};

export interface LaunchNumbers {
  vcpu: number;
  quota: number;
  ips: number;
  usable: number;
  nodes: number;
  workers: number;
  shown: number;
  booting: boolean;
  driver: boolean;
  ready: boolean;
  failed: boolean;
  cause: "ok" | "quota" | "subnet";
}

/** Plates for the launch scene (steps 4 and 7): the dial, the two racks, and what the cluster is doing. */
export const platesLaunch = (n: LaunchNumbers): PlateItem[] => {
  const over = n.failed && n.cause === "quota";
  const full = n.failed && n.cause === "subnet";
  const items: PlateItem[] = [
    {
      id: "quota",
      at: [13.7, 3.65, 0.9],
      dx: -150,
      dy: -34,
      ring: over ? "var(--danger-text)" : undefined,
      factory: ["VCPU QUOTA", `${n.vcpu} OF ${n.quota}${over ? " · OVER" : ""}`],
      technical: ["vCPU quota", `${n.vcpu} of ${n.quota} vCPUs`],
    },
    {
      id: "host",
      at: [20.3, 1.4, 0.5],
      dx: -40,
      dy: -40,
      ring: full ? "var(--danger-text)" : undefined,
      factory: ["HOST SUBNET", `${n.ips} OF ${n.usable} IPS`],
      technical: ["Host subnet", `${n.ips} of ${n.usable} IPs`],
    },
    {
      id: "container",
      at: [20.3, 7.8, 0.5],
      dx: -70,
      dy: 62,
      ring: full ? "var(--danger-text)" : undefined,
      factory: ["CONTAINER SUBNET", `${n.ips} OF ${n.usable} IPS`],
      technical: ["Container subnet", `${n.ips} of ${n.usable} IPs`],
    },
  ];
  if (n.booting && !n.driver) items.push({ id: "boot", at: [20, 4.2, 1.2], dx: 40, dy: -8, factory: ["RUNTIME BOOTING"], technical: ["Databricks Runtime", "starting on each VM"] });
  if (n.driver) items.push({ id: "driver", at: [17, 4.2, 2], dx: 24, dy: -52, factory: ["DRIVER STARTED"], technical: ["Driver node", n.ready ? "workers registered" : "starting Spark"] });
  if (n.ready) items.push({ id: "workers", at: [22.7, 3, 0.75], dx: 34, dy: -40, factory: [`${n.workers} WORKERS REGISTERED`, n.workers > n.shown ? `${n.shown} SHOWN` : `${n.workers * 8} CORES`], technical: [`${n.workers} workers registered`, `${n.workers * 8} cores`] });
  if (n.failed) items.push({ id: "stop", at: [19.5, 4.4, 0.4], dx: -10, dy: 74, ring: "var(--danger-text)", factory: ["CLUSTER NEVER STARTS"], technical: ["state TERMINATED"] });
  return items;
};

export const plates5 = (compute: "classic" | "serverless"): PlateItem[] => [
  { id: "hall", at: [10.4, 6.8, 2.1], dx: 24, dy: -44, factory: ["WARM CAPACITY", "DATABRICKS-MANAGED"], technical: ["Serverless compute", "warm capacity"] },
  compute === "classic"
    ? { id: "vms", at: [20, 4.2, 1.6], dx: -50, dy: -44, factory: ["YOUR VMS", "IN YOUR SUBSCRIPTION"], technical: ["Classic compute", "VMs in your VNet"] }
    : { id: "vms", at: [20, 4.2, 0.6], dx: -50, dy: -44, factory: ["NO VMS HERE", "NOTHING TO SIZE"], technical: ["No VMs in your subscription", "no subnet IPs used"] },
  { id: "adls", at: [28.5, 10.4, 0.9], dx: -210, dy: 60, factory: ["YOUR DATA STAYS HERE", "contosolake"], technical: ["Data stays in your ADLS", "contosolake"] },
];

export const plates6 = (storage: "adls" | "workspace" | null): PlateItem[] => {
  const all: PlateItem[] = [
    { id: "adls", at: [28.5, 8.2, 0.9], dx: -60, dy: 48, ring: "var(--focus-ring)", factory: ["YOUR DATA", "contosolake"], technical: ["ADLS Gen2 account", "contosolake"] },
    { id: "workspace", at: [28.5, 2.9, 0.9], dx: -60, dy: -44, ring: "var(--focus-ring)", factory: ["WORKSPACE STORAGE", "SYSTEM DATA"], technical: ["Workspace storage account", "workspace system data"] },
  ];
  return all.filter((p) => storage === null || p.id === storage);
};

export type Target = "control" | "hall" | "classic" | "adls" | "wss";

/** One plate per drop target that already holds a correct chip. */
export const plates8 = (targets: Target[]): PlateItem[] => {
  const all: Record<Target, PlateItem> = {
    control: { id: "control", at: [2.6, 2.8, 2.3], dx: -70, dy: -44, ring: "var(--success-text)", factory: ["CONTROL PLANE", "DATABRICKS RUNS IT"], technical: ["Control plane", "Databricks account"] },
    hall: { id: "hall", at: [10.4, 6.8, 2.1], dx: 24, dy: -44, ring: "var(--success-text)", factory: ["SERVERLESS PLANE", "DATABRICKS RUNS IT"], technical: ["Serverless compute plane", "Databricks account"] },
    classic: { id: "classic", at: [20, 4.2, 1.6], dx: -50, dy: -44, ring: "var(--success-text)", factory: ["CLASSIC PLANE", "YOU OWN THE LAND"], technical: ["Classic compute plane", "your subscription, VNet, quota"] },
    adls: { id: "adls", at: [28.5, 10.4, 0.9], dx: -210, dy: 60, ring: "var(--success-text)", factory: ["YOUR DATA", "YOU OWN IT"], technical: ["ADLS Gen2 account", "contosolake"] },
    wss: { id: "wss", at: [28.5, 0.9, 0.9], dx: -130, dy: -44, ring: "var(--success-text)", factory: ["WORKSPACE STORAGE", "DATABRICKS MANAGES IT"], technical: ["Workspace storage account", "system data"] },
  };
  return targets.map((t) => all[t]);
};
