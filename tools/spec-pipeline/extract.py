import sys, json, io, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import world, screens as S, spec_data as D, layout as L, panel as P, build as B
out = {"stations": {}, "scenes": {}, "panels": {}, "controls": {}, "legend": {}, "points": world.POINTS}
for sc, st in S.STATIONS.items():
    out["stations"][sc] = st
    objs = []
    for i in S.SCENES[sc]:
        o = S.ALL[i]
        objs.append({"id": i, "label": o[0], "c0": o[1], "c1": o[2], "r0": o[3], "r1": o[4], "h": o[5], "focal": bool(L.is_focal(sc, i))})
    plates = []
    for pl in L.place(sc):
        d = {k: (list(v) if isinstance(v, tuple) else v) for k, v in pl.items()}
        plates.append(d)
    lines = [{"name": n, "pts": [list(p) for p in pts], "style": s} for (n, pts, s) in D.LINES.get(sc, [])]
    fixed = {k: {"rect": list(v[:4]), "views": v[4], "desc": v[5]} for k, v in D.FIXED.get(sc, {}).items()}
    markers = []
    for pnt in S.SCENE_POINTS.get(sc, []):
        x, y = world.proj(*world.POINTS[pnt], 0, st)
        markers.append({"id": pnt, "x": x, "y": y, "label": B.MLABEL.get(pnt, "") if hasattr(B, "MLABEL") else ""})
    out["scenes"][sc] = {"objects": objs, "plates": plates, "lines": lines, "fixed": fixed, "markers": markers}
    try:
        f, c = B.legend_ids(sc, split=True)
        out["legend"][sc] = {"focal": f, "context": c}
    except Exception as e:
        out["legend"][sc] = {"error": str(e)}
out["legendNames"] = {k: list(v) if isinstance(v, tuple) else v for k, v in B.LEGEND_NAMES.items()}
out["legendExtra"] = {k: list(v) if isinstance(v, tuple) else v for k, v in getattr(B, "LEGEND_EXTRA", {}).items()}
out["s9tags"] = {k: list(v) for k, v in D.S9_TAGS.items()}
out["route"] = D.ROUTE; out["qroute"] = D.QROUTE; out["relay"] = D.RELAY; out["fence"] = D.FENCE
for n in range(1, 10):
    kind, title, blocks = P.parse_panel(n)
    out["panels"][n] = {"kind": kind, "title": title, "blocks": [list(b) for b in blocks], "facts": P.facts(n), "chips": P.CHIPS.get(n), "header": P.header_line(n)}
    out["controls"][n] = P.CONTROLS.get(n)
out["stepper"] = {"labels": P.LABELS, "times": P.TIMES}
with io.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "lesson0101.json"), "w", encoding="utf-8") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1, default=lambda o: list(o) if isinstance(o, (set, tuple)) else str(o))
print("ok")
