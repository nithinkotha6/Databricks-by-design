"""Placement + markdown tables for the 01.01 screen spec (scratch)."""
import math
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world import box, proj, POINTS  # noqa: E402
from screens import STATIONS, SCENES, SCENE_POINTS, ALL, PANEL_H  # noqa: E402
import spec_data as D  # noqa: E402

SAFE = (56, 104, 918, 772)
ZONE_W = {"S1": 160, "S2": 173, "S3": 199, "S4": 160, "S5": 173, "S6": 212, "S7": 212, "S8": 212, "S9a": 160,
          "S9b": 160}
CLOCK_W = {"S1": 100, "S2": 100, "S3": 125, "S4": 125, "S5": 125, "S6": 125, "S7": 216, "S8": 282, "S9a": 125,
           "S9b": 125}
MINI_W = {"S1": 160, "S2": 160, "S3": 160, "S4": 160, "S5": 160, "S6": 167, "S7": 160, "S8": 167, "S9a": 160,
          "S9b": 160}


def overlays(scene):
    return [(48, 96, 48 + ZONE_W[scene], 152), (48, 160, 48 + CLOCK_W[scene], 192), (389, 96, 585, 132),
            (926 - MINI_W[scene], 96, 926, 150), (48, 744, 184, 780)]


OVERLAYS = None
LV0 = dict(fc=6.7, tc=6.6, h=20, lh=14, pad=6)
LV1 = dict(fc=8.4, tc=7.2, h=24, lh=16, pad=8)


def lv(scene):
    return LV0 if scene in D.L0 else LV1


def plate_size(f, t, v):
    lines_t = t.split("\n") if t else [""]
    lines_f = f.split("\n") if f else [""]
    w = max(max(len(x) for x in lines_f) * v["fc"], max(len(x) for x in lines_t) * v["tc"]) + 2 * v["pad"]
    n = max(len(lines_t), len(lines_f))
    return int(math.ceil(w / 2.0) * 2), v["h"] + (n - 1) * v["lh"]


def area(a, b):
    w = min(a[2], b[2]) - max(a[0], b[0])
    h = min(a[3], b[3]) - max(a[1], b[1])
    return w * h if w > 0 and h > 0 else 0


def hit(a, b, m=4):
    return a[0] < b[2] + m and b[0] < a[2] + m and a[1] < b[3] + m and b[1] < a[3] + m


def all_ids(scene):
    return list(SCENES[scene]) + D.context_ids(scene)


FLAT = {"S3": ("landing-lot",), "S4": ("lane-in", "bay-orders-raw"), "S5": ("belt-1", "belt-2", "bay-orders-raw", "bay-shipments-raw", "bay-silver", "bay-gold-fact", "bay-gold-dim"),
        "S6": ("bay-orders-raw", "bay-shipments-raw", "bay-silver", "bay-gold-fact", "bay-gold-dim", "quarantine-cage"),
        "S8": ("bay-gold-fact",)}


def obstacles(scene):
    st = STATIONS[scene]
    out = {}
    for i in all_ids(scene):
        o = ALL[i]
        if o[5] >= 0.5 or (scene in D.L0 and (i.startswith("bay-") or i == "quarantine-cage")) or i in FLAT.get(scene, ()):
            out[i] = box(o, st)[2]
    return out


def blocks(scene):
    b = overlays(scene) + [(670, 780 - PANEL_H[scene], 926, 780)]
    b += [r[:4] for k, r in D.FIXED.get(scene, {}).items() if (scene, k) not in D.NONBLOCK]
    if scene == "S9b":
        b += [r for r, _ in D.marker_tags().values()]
    if scene in SCENE_POINTS:
        st = STATIONS[scene]
        d = 18 if scene in D.L0 else 22
        for p in SCENE_POINTS[scene]:
            if p in ("west-gate", "main-gate"):
                continue
            x, y = proj(*POINTS[p], 0, st)
            cx, cy = D.marker_center(scene, x, y)
            b.append((cx - d / 2, cy - d / 2, cx + d / 2, cy + d / 2))
    return b


_CACHE = {}


def is_focal(scene, i):
    role = D.ROLE.get((scene, i), "focal")
    return i in SCENES[scene] and (role == "focal" or role.startswith("slider"))


def place(scene):
    if scene in _CACHE:
        return _CACHE[scene]
    plates = D.PLATES.get(scene, [])
    sizes = [plate_size(p[1], p[2], lv(scene)) for p in plates]
    n = len(plates)
    orders = [list(range(n)), sorted(range(n), key=lambda i: -sizes[i][0] * sizes[i][1]),
              sorted(range(n), key=lambda i: -sizes[i][1]), list(reversed(range(n)))]
    best = None
    for order in orders:
        res = _place(scene, [plates[i] for i in order])
        cost = 1e9 if any(p["side"] == "FAILED" for p in res) else (
            sum(p["lead"] for p in res) + 0.05 * sum(p["cover"] for p in res))
        if best is None or cost < best[0]:
            back = [None] * n
            for k, i in enumerate(order):
                back[i] = res[k]
            best = (cost, back)
    _CACHE[scene] = best[1]
    return best[1]


def _place(scene, plates):
    st = STATIONS[scene]
    v = lv(scene)
    fixed = blocks(scene)
    obs = obstacles(scene)
    placed, out = [], []
    for anchor, f, t, pref, when in plates:
        a, top, bb = box(ALL[anchor], st)
        w, h = plate_size(f, t, v)
        cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
        base = {"above": (cx - w / 2, bb[1] - 10 - h), "below": (cx - w / 2, bb[3] + 8),
                "left": (bb[0] - 10 - w, cy - h / 2), "right": (bb[2] + 10, cy - h / 2)}
        best = None
        for side, (bx, by) in base.items():
            for dy in range(-160, 161, 8):
                for dx in range(-240, 241, 16):
                    x, y = round(bx + dx), round(by + dy)
                    r = (x, y, x + w, y + h)
                    if r[0] < SAFE[0] or r[2] > SAFE[2] or r[1] < SAFE[1] or r[3] > SAFE[3]:
                        continue
                    if any(hit(r, q) for q in fixed) or any(hit(r, q) for q in placed):
                        continue
                    cover = sum(area(r, ob) for i, ob in obs.items() if i != anchor)
                    fcover = sum(area(r, ob) for i, ob in obs.items() if i != anchor and is_focal(scene, i))
                    own = area(r, bb) if anchor in obs else 0
                    px, py = min(max(top[0], r[0]), r[2]), min(max(top[1], r[1]), r[3])
                    lead = math.hypot(px - top[0], py - top[1])
                    score = (fcover * 2 + (300 if fcover > 0 else 0) + cover * 0.05 + own * 0.04 + lead
                             + (0 if side == pref else 18))
                    if best is None or score < best[0]:
                        best = (score, side, r, cover, lead, (round(px), round(py)))
        if best is None:
            out.append(dict(anchor=anchor, f=f, t=t, when=when, w=w, h=h, side="FAILED", rect=(0, 0, 0, 0),
                            top=(round(top[0]), round(top[1])), cover=0, lead=0, leader_from=(0, 0)))
            continue
        placed.append(best[2])
        out.append(dict(anchor=anchor, f=f, t=t, when=when, w=w, h=h, side=best[1], rect=best[2],
                        top=(round(top[0]), round(top[1])), cover=best[3], lead=best[4], leader_from=best[5]))
    return out


# ------------------------------------------------------------------ markdown
NAME = {}


def g(v):
    s = f"{v:g}"
    return s.replace("-", "−")


def objects_md(scene, names):
    st = STATIONS[scene]
    rows = ["| Object (dictionary ID · instance) | Role | Footprint c, r · height | Anchor x, y | Sprite box x · y |",
            "|---|---|---|---|---|"]
    focal = SCENES[scene]
    for i in all_ids(scene):
        o = ALL[i]
        a, t, bb = box(o, st)
        if not D.in_frame(bb):
            continue
        role = D.ROLE.get((scene, i), "focal" if i in focal else "context")
        if (scene, i) in D.NOTE:
            role += " · " + D.NOTE[(scene, i)]
        if not D.fully_in(bb):
            role += " · partly in frame"
        fp = f"{g(o[1])}–{g(o[2])}, {g(o[3])}–{g(o[4])} · {g(o[5])}"
        rows.append(f"| {names[i]} | {role} | {fp} | {a[0]:.0f}, {a[1]:.0f} | "
                    f"{bb[0]:.0f}–{bb[2]:.0f} · {bb[1]:.0f}–{bb[3]:.0f} |")
    return "\n".join(rows)


def markers_md(scene, labels):
    st = STATIONS[scene]
    if scene not in SCENE_POINTS:
        return ""
    d = 18 if scene in D.L0 else 22
    rows = [f"| Marker or point | World c, r | Ground point x, y | Marker plate center (⌀ {d} px) |", "|---|---|---|---|"]
    for p in SCENE_POINTS[scene]:
        c, r = POINTS[p]
        x, y = proj(c, r, 0, st)
        if p in ("west-gate", "main-gate"):
            rows.append(f"| {labels[p]} | {g(c)}, {g(r)} | {x:.0f}, {y:.0f} | — (no plate) |")
        else:
            cx, cy = D.marker_center(scene, x, y)
            rows.append(f"| {labels[p]} | {g(c)}, {g(r)} | {x:.0f}, {y:.0f} | {cx:.0f}, {cy:.0f} |")
    return "\n".join(rows)


def esc(s):
    return s.replace("|", "\\|")


def plates_md(scene, names):
    rows = ["| Plate on | Factory View | Technical View | Size w × h | Top-left x, y | Leader: plate edge → object |",
            "|---|---|---|---|---|---|"]
    for p in place(scene):
        if p["side"] == "FAILED":
            raise SystemExit(f"FAILED plate {scene} {p['anchor']}")
        f = p["f"].replace("\n", " / ") if p["f"] else "— (Technical only)"
        t = p["t"].replace("\n", " / ") if p["t"] else "—"
        who = names.get(p["anchor"], p["anchor"])
        if p["when"]:
            who += f" — {p['when']}"
        r = p["rect"]
        lead = "touching (no leader)" if p["lead"] < 6 else f"{p['leader_from'][0]}, {p['leader_from'][1]} → {p['top'][0]}, {p['top'][1]}"
        rows.append(f"| {esc(who)} | {esc(f)} | {esc(t)} | {p['w']} × {p['h']} | {r[0]}, {r[1]} | {lead} |")
    return "\n".join(rows)


def lines_md(scene):
    rows = ["| Line | Style | Screen points (x, y) |", "|---|---|---|"]
    for name, pts, style in D.LINES.get(scene, []):
        sp = D.line_points(scene, pts)
        rows.append(f"| {name} | {style} | " + " → ".join(f"{x:.0f}, {y:.0f}" for x, y in sp) + " |")
    return "\n".join(rows) if len(rows) > 2 else ""


def tags_md():
    rows = ["| Marker | Tag text (`mono-xs`, Technical View only) | Tag rect x0, y0 → x1, y1 |", "|---|---|---|"]
    lab = {"m2-storage": "②", "m3-assembly": "③", "m4-ledger": "④", "m5-refinery": "⑤", "m6-security": "⑥",
           "m7-counter": "⑦", "m8-showroom": "⑧"}
    for p, (r, text) in D.marker_tags().items():
        rows.append(f"| {lab[p]} | {text} | {r[0]}, {r[1]} → {r[2]}, {r[3]} |")
    return "\n".join(rows)


def check():
    """Report failures, coverage of tall sprites, and focal objects clipped by overlays."""
    bad = 0
    for sc in STATIONS:
        for p in place(sc):
            if p["side"] == "FAILED":
                print("FAILED", sc, p["anchor"]); bad += 1
            elif p["cover"] > 0:
                obs = obstacles(sc)
                who = [f"{i}{'*' if is_focal(sc, i) else ''}" for i, ob in obs.items()
                       if i != p["anchor"] and area(p["rect"], ob) > 0]
                print(f"cover {sc:4s} {p['anchor']:18s} {p['cover']:5.0f}px² {p['rect']} -> {', '.join(who)}")
        st = STATIONS[sc]
        for i in [i for i in SCENES[sc] if is_focal(sc, i)]:
            bb = box(ALL[i], st)[2]
            for q in overlays(sc) + [(670, 780 - PANEL_H[sc], 926, 780)] + [r[:4] for r in D.FIXED.get(sc, {}).values()]:
                if area(bb, q) > 0.25 * max(1, (bb[2] - bb[0]) * (bb[3] - bb[1])):
                    print(f"overlay hides >25% of {sc} {i} {tuple(round(v) for v in bb)} by {q}")
    return bad


if __name__ == "__main__":
    for sc in (sys.argv[1:] or STATIONS):
        print(f"\n## {sc}")
        for p in place(sc):
            print(f"{p['anchor']:18s} {p['w']:4d}x{p['h']:<3d} {p['side']:6s} {p['rect']} cover={p['cover']:5.0f} "
                  f"lead={p['lead']:4.0f}")
    print("\n# check")
    check()
