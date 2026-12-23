import type { Footprint } from "@/sim/iso";
import { at, box, S } from "../migration/world";
import type { PartId } from "./store";

/** The four Synapse parts a learner can inspect (step 1), with what each can and cannot do. */
export const PARTS: Record<PartId, { label: string; real: string; can: string; cannot: string; where: () => Footprint; point: () => [number, number, number] }> = {
  dedicated: {
    label: "Pool",
    real: "Dedicated SQL pool",
    can: "hold every layer and Views",
    cannot: "grow past 30,000 DWU",
    where: () => box("synapse", S.pool.u0, S.pool.u1, S.pool.v0, S.pool.v1, S.pool.h),
    point: () => at("synapse", 6.1, S.pool.v0, S.pool.h),
  },
  adls: {
    label: "ADLS",
    real: "ADLS Gen2",
    can: "land API and external files",
    cannot: "feed Power BI directly",
    where: () => box("synapse", S.yard.u0, S.yard.u1, S.yard.v0, S.yard.v1, 0.2),
    point: () => at("synapse", 2.1, S.yard.v0),
  },
  spark: {
    label: "Spark",
    real: "Apache Spark pool",
    can: "pull APIs and external data",
    cannot: "bypass the pool",
    where: () => box("synapse", 0.5, 3.4, 6.1, 7.2, 1.1),
    point: () => at("synapse", 1.9, 6.5, 1.1),
  },
  pipeline: {
    label: "ETL",
    real: "Synapse ETL",
    can: "run ETL inside the pool",
    cannot: "make the pool any bigger",
    where: () => box("synapse", S.lane.u0, S.lane.u1, S.lane.v0, S.lane.v1, 0.1),
    point: () => at("synapse", 4.0, 4.85, 0.1),
  },
};

export const PART_ORDER: PartId[] = ["dedicated", "adls", "spark", "pipeline"];
