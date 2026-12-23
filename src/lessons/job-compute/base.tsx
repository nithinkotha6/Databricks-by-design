"use client";

import { CrewsBase } from "../dispatch-tower";

/*
 * The base world, drawn once under every step: the crews zone of the Dispatch Tower lot (the floor of the three crew bays). The bays themselves are drawn by each step's Scene
 * from the model's run, because they move with the playhead (boot bar, crew landing, DBU meter); the Base holds nothing that depends on time.
 */
export function Base() {
  return <CrewsBase job={false} serverless={false} allPurpose={false} />;
}
