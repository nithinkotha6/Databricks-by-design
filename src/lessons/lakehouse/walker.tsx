"use client";

import type { ComponentProps } from "react";
import { Walker as BaseWalker } from "../walker";
import { at, type LotId } from "./world";

/** The shared `Walker` with 01.02's lot-local (u, v) waypoints mapped to world tiles. */
export function Walker({ lot, route, ...rest }: { lot: LotId; route: ReadonlyArray<readonly [number, number]> } & Omit<ComponentProps<typeof BaseWalker>, "route">) {
  return (
    <BaseWalker
      route={route.map(([u, v]) => {
        const [c, r] = at(lot, u, v);
        return [c, r] as const;
      })}
      {...rest}
    />
  );
}
