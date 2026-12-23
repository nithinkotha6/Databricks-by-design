import { landTotal } from "@/sim/primitives/compute";
import { SHOWN } from "./world";

/*
 * Lesson 01.03 model. A cluster launch asks Azure for one VM per node (a driver and its workers). Each VM takes one IP address in the host
 * subnet and one in the container subnet (Azure Databricks docs, VNet injection) and needs vCPUs from the subscription's quota. The sizes
 * below are ILLUSTRATIVE; the arithmetic is not: a subnet of /N has 2^(32-N) addresses, Azure reserves five, and the docs give the maximum
 * number of nodes as the number of addresses minus five. The model treats a cluster as all-or-nothing: if any node cannot be created, the
 * cluster does not start. Quota is checked as each VM is requested, then the VM's two IPs are taken, so the smaller limit is hit first
 * (a tie counts as quota).
 */

export const NODE_TYPE = "Standard_E8ds_v4";
export const VCPU_PER_NODE = 8;

export type Prefix = 26 | 27 | 28;
export const PREFIXES: Prefix[] = [28, 27, 26];
/** Usable addresses in a subnet: the size minus the five Azure reserves. */
export const usableIps = (p: Prefix) => 2 ** (32 - p) - 5;

/** Illustrative vCPU quota choices for the VM family in the region. */
export const QUOTAS = [64, 128, 256] as const;
export type Quota = (typeof QUOTAS)[number];

export type Cause = "ok" | "quota" | "subnet";

/** Fixed timeline of one launch (ms): the request window is the same length for every cluster size. */
export const T = { request: 700, reqEnd: 2400, boot: 2700, bootEnd: 4500, driver: 4700, end: 8200 } as const;
/** Workstations land 600 ms after the driver, 120 ms apart, then the bots hop on. */
export const readyAt = (workers: number) => T.driver + landTotal(Math.min(workers, SHOWN));

export interface Plan {
  workers: number;
  nodes: number;
  quota: number;
  prefix: Prefix;
  usable: number;
  /** How many nodes the quota allows. */
  quotaNodes: number;
  /** How many nodes both limits allow together. */
  cap: number;
  cause: Cause;
  /** Nodes that get a VM and two IPs before the launch ends (all of them when it succeeds). */
  grant: number;
  /** When node k is requested. */
  at: (k: number) => number;
  /** When the refused request happens (failures only). */
  failAt: number | undefined;
}

export function planLaunch(workers: number, quota: number, prefix: Prefix): Plan {
  const nodes = workers + 1;
  const usable = usableIps(prefix);
  const quotaNodes = Math.floor(quota / VCPU_PER_NODE);
  const cap = Math.min(quotaNodes, usable);
  const cause: Cause = nodes <= cap ? "ok" : quotaNodes <= usable ? "quota" : "subnet";
  const grant = Math.min(nodes, cap);
  const gap = (T.reqEnd - T.request) / nodes;
  const at = (k: number) => T.request + k * gap;
  return { workers, nodes, quota, prefix, usable, quotaNodes, cap, cause, grant, at, failAt: cause === "ok" ? undefined : at(grant) + 120 };
}

/** The launch's step-by-step in the order the docs and the lesson describe it. */
export const LAUNCH_STEPS = ["Request VMs", "Boot the runtime", "Start the driver", "Register workers"] as const;

/* ── The failures ─────────────────────────────────────────────────────────────────────────── */

export const ERRORS = {
  quota: {
    code: "AZURE_QUOTA_EXCEEDED_EXCEPTION",
    short: "vCPU quota exceeded",
    message: "<placeholder: Azure refused a VM because the subscription's vCPU quota for this VM family would be exceeded>",
    cause: "The vCPU quota is an Azure limit on your subscription, per region and VM family.",
    fix: "Ask Azure for a higher vCPU quota, pick a smaller cluster, or use a VM family you have quota for.",
  },
  subnet: {
    code: "SUBNET_EXHAUSTED_FAILURE",
    short: "Subnet out of IP addresses",
    message: "<placeholder: the workspace subnets have no free IP addresses for another node>",
    cause: "Each node needs one IP in the host subnet and one in the container subnet, so the smaller subnet caps the nodes.",
    fix: "Run a smaller cluster, or deploy the workspace with bigger subnets: their size cannot be changed after deployment.",
  },
} as const;

/** The cluster record's shape from the Azure Databricks clusters API (values are placeholders). */
export const errorShape = (cause: Exclude<Cause, "ok">): string[] => [`"state": "TERMINATED",`, `"state_message": "<placeholder text>",`, `"termination_reason": {`, `  "code": "${ERRORS[cause].code}"`, `}`];

/* ── Storage (step 6) ─────────────────────────────────────────────────────────────────────── */

export type StorageId = "adls" | "workspace";
export interface StorageRow {
  id: StorageId;
  account: string;
  lives: string;
  holds: string[];
  controlled: string;
}

export const STORAGE_ROWS: StorageRow[] = [
  {
    id: "adls",
    account: "contosolake (ADLS Gen2)",
    lives: "Your subscription, your resource group",
    holds: ["Your data: Delta tables and files such as contoso.bronze.orders", "Containers such as landing, uc-managed and legacy-lake"],
    controlled: "You: role assignments and the storage credential that Unity Catalog uses",
  },
  {
    id: "workspace",
    account: "Workspace storage account (name generated)",
    lives: "Your subscription, the managed resource group",
    holds: ["Workspace system data: job run results, notebook revisions, logs", "The default workspace catalog, if Unity Catalog was enabled automatically", "DBFS root (legacy)"],
    controlled: "Databricks: do not delete or modify it, the workspace depends on it",
  },
];
