import { COMPLETED_LINE, PRODUCT_NAME } from "../brand.ts";

/**
 * The route on the Learning Completion Record: nine stops, one question through the campus. The buildings, topics
 * and lesson codes are the approved record design; the test next to this file checks every code exists in the course.
 * Pure data.
 */
export interface Station {
  /** Building name, broken into the lines it is set in. */
  building: string[];
  /** The topic stop, broken into the lines it is set in. */
  topic: string[];
  /** Lesson code of the stop on the route. */
  code: string;
}

export const ROUTE_STATIONS: readonly Station[] = [
  { building: ["Receiving Docks"], topic: ["Auto", "Loader"], code: "07.02" },
  { building: ["Conveyor Hall"], topic: ["Structured", "Streaming"], code: "06.02" },
  { building: ["Change-Order", "Desk"], topic: ["Change", "data capture"], code: "08.02" },
  { building: ["Ledger Room"], topic: ["Delta", "log"], code: "02.02" },
  { building: ["Security Office"], topic: ["Unity", "Catalog"], code: "05.02" },
  { building: ["Assembly Floor"], topic: ["Spark", "+ Photon"], code: "04.04" },
  { building: ["Self-Building", "Line"], topic: ["Lakeflow", "pipelines"], code: "09.03" },
  { building: ["Service Counter"], topic: ["SQL", "warehouse"], code: "12.02" },
  { building: ["Architect's", "Office"], topic: ["Architecture", "patterns"], code: "13.04" },
];

/** The sentence the record's route is introduced with. */
export const ROUTE_INTRO =
  "The route below follows one question through every building on the campus, from the first file that arrives to the architecture that holds it all together.";

export const COMPLETION_LINES = (lessons: number) => [`completed all ${lessons} lessons of ${PRODUCT_NAME}:`, "Azure Databricks, under the hood."];

/** Printed under the disclaimer on the record and in the PDF. */
export const COMPLETION_NOTE = `${PRODUCT_NAME} | ${COMPLETED_LINE}`;
