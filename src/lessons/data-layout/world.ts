import { STATIONS, viewOf } from "../tuning-shop";

/** Camera stations of lesson 11.03: the kit's own, plus one that frames the Z-path and the rack together. */
export const ST = {
  layout: STATIONS.layout,
  rooms: STATIONS.rooms,
  z: STATIONS.z,
  rack: STATIONS.rack,
  zRack: viewOf({ c0: 33.4, c1: 60.2, r0: 18.5, r1: 34.2, h: 0 }, 130),
} as const;
