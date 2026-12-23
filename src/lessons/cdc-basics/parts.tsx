"use client";

import { Crate } from "@/sim/primitives/objects";
import { Box } from "@/sim/primitives/shapes";
import { W } from "@/sim/iso";
import { BRONZE_NAME, Chip, Hovered, info, Lift, useMark } from "../change-desk";
import { BRONZE_F, bronzeFile } from "./world";

/*
 * Local part of lesson 08.01 (the kit has the silver table, not the bronze one): the bronze table where the change records land, drawn in the belt zone,
 * south of the belt. Crate i is one file of change records (`new` = just landed, dashed). Pure function of its props; hover id `table-bay`.
 */

export interface BronzeFile {
  i: number;
  state?: "live" | "new";
}

export function BronzeTable({ files = [], label = BRONZE_NAME }: { files?: readonly BronzeFile[]; label?: string }) {
  const { px } = useMark();
  const f = BRONZE_F;
  const [x, y] = W((f.c0 + f.c1) / 2, f.r1, f.h);
  return (
    <Hovered i={info("table-bay", `BRONZE TABLE · ${BRONZE_NAME}`, "Delta table (append-only change records)", "Every change record lands here as a new row: nothing is updated or removed, so every slip is kept")}>
      <g>
        <Box f={f} mat="bronze" sheen />
        {files.map(({ i, state = "live" }) => {
          const [c, r] = bronzeFile(i);
          return (
            <Lift key={i} h={f.h}>
              <Crate c={c} r={r} layer="bronze" size={1.3} state={state === "new" ? "dashed" : "live"} slip />
            </Lift>
          );
        })}
        <Chip x={x} y={y + px(11)} text={label} size={px(6.5)} />
      </g>
    </Hovered>
  );
}
