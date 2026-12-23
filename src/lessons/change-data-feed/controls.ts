import { RATES, VERSIONS, rateLabel } from "./model";

/** Segment options for the controls: values are strings (the segmented control's type). */
export const VERSION_OPTIONS = VERSIONS.map((v) => ({ value: String(v), label: `v${v}` }));
export const RATE_OPTIONS = RATES.map((r, i) => ({ value: String(i), label: rateLabel(r) }));
