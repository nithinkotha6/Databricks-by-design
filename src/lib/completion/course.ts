import { COURSE, LESSON_INDEX, TRACKS } from "@/content/catalog";
import { buildManifest } from "./manifest";

export const MANIFEST = buildManifest(COURSE.version, TRACKS, LESSON_INDEX);
