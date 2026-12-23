import type { Station } from "@/sim/iso";
import { roomCenter, STATIONS, type RoomId } from "../query-engine";

/*
 * Lesson-local layout on the shared planning office. The lesson's steps 2 to 6 rest on one room, moved to the right half of the
 * frame; the left half holds the plan sheet (the tree and the EXPLAIN section it belongs to), and the SQL, a selected operator or
 * the generated code sit under the room. Rectangles are in frame units (the stage's 910 × 716 viewport starts at (32, 80)).
 */

/** The whole office, for the walk (step 1) and the recap. */
export const OFFICE: Station = STATIONS.office;

/** One room, centred in the right half of the frame. */
export const roomAt = (id: RoomId): Station => {
  const [fc, fr] = roomCenter(id);
  return { fc, fr, s: 0.95, cx: 692, cy: 300 };
};

/** The plan sheet: the paper the tree is drawn on. */
export const SHEET = { x: 48, y: 156, w: 422, h: 584 } as const;
/** The tree's box inside the sheet (below the title and the four EXPLAIN section chips). */
export const TREE_BOX = { x: 56, y: 232, w: 406, h: 502 } as const;
/** The card under the room: the query, an operator's printed line, or generated code. */
export const CARD = { x: 530, y: 410, w: 400, h: 142 } as const;
/** Step 1's query card, under the lot's south-west edge. */
export const QUERY_CARD = { x: 48, y: 580, w: 352, h: 150 } as const;
