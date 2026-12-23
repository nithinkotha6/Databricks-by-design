import json, io, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import screens as S
d = json.load(io.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "lesson0101.json"), encoding="utf-8"))
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "src", "lessons", "factory-tour", "spec.ts"))
r = lambda v: round(v, 2)
J = lambda v: json.dumps(v, ensure_ascii=False)
L = []
L.append("// Derived from docs/screens/01-01-factory-tour.md (S{n}.3 positions, S{n}.4 plates, A.8 stations) and")
L.append("// docs/storyboards/01-01-factory-tour.md (panel copy). Frame coordinates are the 1440 × 900 reference frame.")
L.append("// Do not edit by hand: change the docs, then regenerate.")
L.append("")
L.append('import type { Footprint, Station } from "@/sim/iso";')
L.append("")
L.append("export type SceneKey = " + " | ".join(J(k) for k in d["stations"]) + ";")
L.append("")
L.append("export const STATIONS: Record<SceneKey, Station> = {")
for k, (fc, fr, s) in d["stations"].items():
    L.append(f"  {J(k)}: {{ fc: {fc}, fr: {fr}, s: {s}, cx: 487, cy: 438 }},")
L.append("};")
L.append("")
L.append("export interface WorldObject extends Footprint {\n  label: string;\n}")
L.append("")
L.append("/** Every fixture and yard object in the lesson, at its fixed footprint (tiles; h in height units). */")
L.append("export const WORLD: Record<string, WorldObject> = {")
for i, o in S.ALL.items():
    L.append(f"  {J(i)}: {{ label: {J(o[0])}, c0: {o[1]}, c1: {o[2]}, r0: {o[3]}, r1: {o[4]}, h: {o[5]} }},")
L.append("};")
L.append("")
L.append("/** Objects present on each screen; focal objects carry full saturation (Visual Bible 2.11). */")
L.append("export const SCENE_OBJECTS: Record<SceneKey, Array<{ id: string; focal: boolean }>> = {")
for k, sc in d["scenes"].items():
    L.append(f"  {J(k)}: [" + ", ".join(f'{{ id: {J(o["id"])}, focal: {str(o["focal"]).lower()} }}' for o in sc["objects"]) + "],")
L.append("};")
L.append("")
L.append("export interface PlateSpec {\n  id: string;\n  factory: string[];\n  technical: string[];\n  /** Alternate state described by the spec (shown by scene code when that state is on). */\n  note: string;\n  rect: [number, number, number, number];\n  /** Leader: plate edge point → object point; absent where the plate touches its object. */\n  from?: [number, number];\n  to: [number, number];\n}")
L.append("")
L.append("export const PLATES: Record<SceneKey, PlateSpec[]> = {")
for k, sc in d["scenes"].items():
    L.append(f"  {J(k)}: [")
    for pl in sc["plates"]:
        f = [x for x in pl["f"].split("\n")] if pl["f"] else []
        t = [x for x in pl["t"].split("\n")] if pl["t"] else []
        rect = [r(v) for v in pl["rect"]]
        to = [r(v) for v in pl["top"]]
        frm = pl.get("leader_from")
        lead = pl.get("lead") or 0
        frm_s = f", from: {J([r(v) for v in frm])}" if frm and lead > 2 else ""
        L.append(f"    {{ id: {J(pl['anchor'])}, factory: {J(f)}, technical: {J(t)}, note: {J(pl.get('when') or '')}, rect: {J(rect)}{frm_s}, to: {J(to)} }},")
    L.append("  ],")
L.append("};")
L.append("")
L.append("export interface LineSpec {\n  name: string;\n  pts: Array<[number, number]>;\n  style: string;\n}")
L.append("export const LINES: Record<SceneKey, LineSpec[]> = {")
for k, sc in d["scenes"].items():
    L.append(f"  {J(k)}: [" + ", ".join(f'{{ name: {J(ln["name"])}, pts: {J(ln["pts"])}, style: {J(ln["style"])} }}' for ln in sc["lines"]) + "],")
L.append("};")
L.append("")
L.append("export interface FixedSpec {\n  rect: [number, number, number, number];\n  views: \"both\" | \"technical\" | \"factory\";\n  desc: string;\n}")
L.append("export const FIXED: Record<SceneKey, Record<string, FixedSpec>> = {")
for k, sc in d["scenes"].items():
    L.append(f"  {J(k)}: {{" + ", ".join(f'{J(fk)}: {{ rect: {J(fv["rect"])}, views: {J(fv["views"])}, desc: {J(fv["desc"])} }}' for fk, fv in sc["fixed"].items()) + "},")
L.append("};")
L.append("")
L.append("export const MARKERS: Record<SceneKey, Array<{ id: string; x: number; y: number; label: string }>> = {")
for k, sc in d["scenes"].items():
    L.append(f"  {J(k)}: [" + ", ".join(f'{{ id: {J(m["id"])}, x: {r(m["x"])}, y: {r(m["y"])}, label: {J(m["label"])} }}' for m in sc["markers"]) + "],")
L.append("};")
L.append("")
L.append("export const POINTS: Record<string, [number, number]> = " + J({k: list(v) for k, v in d["points"].items()}) + ";")
L.append("export const ROUTE = " + J(d["route"]) + ";")
L.append("export const QUERY_ROUTE = " + J(d["qroute"]) + ";")
L.append("export const RELAY: Array<[number, number]> = " + J(d["relay"]) + ";")
L.append("/** Technical-only real-name tags beside route markers ②–⑧ (side, text). */")
L.append("export const ROUTE_TAGS: Record<string, [\"left\" | \"right\", string]> = " + J(d["s9tags"]) + ";")
L.append("")
L.append("export const LEGEND: Record<SceneKey, { focal: string[]; context: string[] }> = " + J(d["legend"]) + ";")
L.append("/** Legend names: [factory name, real name]. */")
L.append("export const LEGEND_NAMES: Record<string, [string, string]> = " + J(d["legendNames"]) + ";")
L.append("")
L.append("export type PanelBlock =\n  | [\"para\", string]\n  | [\"note\", string, string]\n  | [\"list\", string[]]\n  | [\"predict\", string, string[]]\n  | [\"reveal\", string]\n  | [\"recap\", string];")
L.append("export interface PanelSpec {\n  kind: string;\n  title: string;\n  chips: string[];\n  blocks: PanelBlock[];\n  /** Facts tiles as written in the storyboard: [label, value]. */\n  facts: Array<[string, string]>;\n  factsMini: string;\n  log: string[];\n}")
L.append("export const PANELS: Record<number, PanelSpec> = {")
for n in map(str, range(1, 10)):
    pn = d["panels"][n]
    facts, mini, log = pn["facts"]
    L.append(f"  {n}: {{ kind: {J(pn['kind'])}, title: {J(pn['title'])}, chips: {J(pn['chips'])}, blocks: {J(pn['blocks'])}, facts: {J(facts)}, factsMini: {J(mini)}, log: {J(log)} }},")
L.append("};")
L.append("")
L.append("export type ControlRow = [\"button\" | \"large\" | \"switch\" | \"segmented\" | \"slider\" | \"tray\" | \"link\", string, string];")
L.append("export const CONTROLS: Record<number, ControlRow[]> = " + J({int(k): v for k, v in d["controls"].items()}) + ";")
L.append("")
L.append("export const STEPPER = " + J(d["stepper"]) + ";")
text = "\n".join(L) + "\n"
import os
os.makedirs(os.path.dirname(OUT), exist_ok=True)
io.open(OUT, "w", encoding="utf-8", newline="\n").write(text)
print("wrote", len(text), "chars", len(L), "lines")
