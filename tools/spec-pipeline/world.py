"""World model + camera stations for Lesson 01.01 screen specs (scratch)."""
import math

VX, VY, VW, VH = 32, 80, 910, 716          # scene viewport in the 1440 x 900 frame
CX, CY = VX + VW / 2, VY + VH / 2          # viewport center (487, 438)

# ---------------------------------------------------------------- world model
# id: (label, c0, c1, r0, r1, height_units)
FIXTURES = {
    "receiving-docks":   ("07 RECEIVING DOCKS", 1, 6, 2, 5, 1.5),
    "conveyor-hall":     ("06 CONVEYOR HALL", 2, 10, 11, 14, 1.0),
    "change-order-desk": ("08 CHANGE-ORDER DESK", 3, 8, 15.5, 18, 1.0),
    "visitor-center":    ("01 VISITOR CENTER", 3, 8, 33, 37, 1.5),
    "dispatch-tower":    ("10 DISPATCH TOWER", 13, 15, 4, 6, 4.0),
    "planning-office":   ("04 PLANNING OFFICE", 17, 23, 8.5, 11.5, 2.5),
    "assembly-floor":    ("03 ASSEMBLY FLOOR", 11, 27, 12, 20, 0.25),
    "self-building-line": ("09 SELF-BUILDING LINE", 28, 33, 11, 15, 1.5),
    "tuning-shop":       ("11 TUNING SHOP", 28, 32, 16, 20, 1.5),
    "security-office":   ("05 SECURITY OFFICE", 14, 18, 30, 34, 2.0),
    "ledger-room":       ("02 LEDGER ROOM", 22, 27, 31, 35, 1.5),
    "service-counter":   ("12 SERVICE COUNTER", 35, 39, 15, 18, 2.0),
    "showroom":          ("SHOWROOM (floor)", 39, 43, 11, 19, 0.0),
    "architects-office": ("13 ARCHITECT'S OFFICE", 35, 40, 3, 7, 2.0),
    "repair-bay":        ("14 REPAIR BAY", 35, 40, 31, 35, 1.5),
    "head-office":       ("HEAD OFFICE", -8, -5, 1, 4, 2.0),
    "turnkey-hall":      ("TURNKEY HALL", -8, -4, 6, 9, 2.0),
    "depot-web":         ("WEB STORE depot", -7, -5, 16, 18, 1.0),
    "depot-ship":        ("SHIPPING depot", -7, -5, 23, 25, 1.0),
}
YARD = {
    "landing-lot":       ("landing lot", 1, 9, 19, 25, 0.0),
    "bay-orders-raw":    ("bronze.orders_raw", 12, 16, 24, 27, 0.0),
    "bay-shipments-raw": ("bronze.shipments_raw", 12, 16, 20.5, 23, 0.0),
    "belt-1":            ("belt 1", 16.5, 21, 23.5, 24.5, 0.1),
    "merge-point":       ("merge point", 17.25, 18.25, 23.5, 24.5, 0.6),
    "qc-gate":           ("QC gate", 19.25, 20.25, 23.25, 24.75, 1.5),
    "quarantine-cage":   ("quarantine", 19.25, 20.25, 25.5, 26.5, 1.0),
    "bay-silver":        ("silver.shipments", 21, 25, 22, 26, 0.0),
    "belt-2":            ("belt 2", 25.5, 30, 23.5, 24.5, 0.1),
    "bay-gold-fact":     ("gold.fact_shipments", 30, 35, 22, 26, 0.0),
    "bay-gold-dim":      ("gold.dim_region", 30.5, 32.5, 27, 28.5, 0.0),
    "turnstile-bronze":  ("gate B", 13.5, 14.5, 27.5, 28, 1.5),
    "turnstile-silver":  ("gate S", 22.5, 23.5, 27, 27.5, 1.5),
    "turnstile-gold":    ("gate G", 33.5, 34.5, 27, 27.5, 1.5),
    "control-booth":     ("booth", 11.5, 13.5, 14, 16, 2.0),
    "ws-1":              ("W1", 15, 17, 14, 16, 0.75),
    "ws-2":              ("W2", 18, 20, 14, 16, 0.75),
    "ws-3":              ("W3", 21, 23, 14, 16, 0.75),
    "ws-4":              ("W4", 24, 26, 14, 16, 0.75),
    "standby-pad-wh":    ("standby pad", 33, 35, 15.5, 17.5, 0.1),
    "queue-lane":        ("queue", 40, 42, 16.75, 17.25, 0.5),
    "screen-cfo":        ("CFO screen", 40, 41, 12, 12.2, 1.0),
    "screen-b":          ("screen B", 41.75, 42.75, 12, 12.2, 1.0),
    "screen-c":          ("screen C", 40, 41, 14, 14.2, 1.0),
    "ledger-orders":     ("ledger", 12.15, 12.9, 26.1, 26.85, 0.75),
    "ip-slots":          ("IP post", 0.1, 0.6, 6.4, 6.6, 1.0),
}
WORLD = {**FIXTURES, **YARD}

POINTS = {  # named world points (c, r)
    "west-gate": (0, 21), "main-gate": (5.5, 40),
    "m1-you-are-here": (5.5, 32.3), "m2-storage": (5, 22), "m3-assembly": (19, 17.5),
    "m4-ledger": (12.5, 27.6), "m5-refinery": (23, 24), "m6-security": (16, 29.4),
    "m7-counter": (37, 18.6), "m8-showroom": (41, 16),
    "q1-counter": (39.6, 15.5), "q2-badge": (16, 32), "q3-plan": (37, 15.2),
    "q4-read": (30, 22), "q5-compute": (33.5, 25.5), "q6-return": (40.5, 12.6),
}


def proj(c, r, h, st):
    fc, fr, s = st
    x = CX + ((c - fc) - (r - fr)) * 32 * s
    y = CY + ((c - fc) + (r - fr)) * 16 * s - h * 32 * s
    return x, y


def box(obj, st):
    _, c0, c1, r0, r1, h = obj
    pts = [proj(c, r, z, st) for c in (c0, c1) for r in (r0, r1) for z in (0, h)]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    anchor = proj((c0 + c1) / 2, (r0 + r1) / 2, 0, st)
    top = proj((c0 + c1) / 2, (r0 + r1) / 2, h, st)
    return anchor, top, (min(xs), min(ys), max(xs), max(ys))


STATIONS = {}


def station_for(s, world_pt, screen_pt):
    """Return (fc, fr, s) so that world_pt projects to screen_pt."""
    c, r = world_pt
    sx, sy = screen_pt
    a = (sx - CX) / (32 * s)   # (c - fc) - (r - fr)
    b = (sy - CY) / (16 * s)   # (c - fc) + (r - fr)
    dc, dr = (a + b) / 2, (b - a) / 2
    return (round(c - dc, 3), round(r - dr, 3), s)


def report(name, st, ids, pts=()):
    print(f"\n=== {name}: focus=({st[0]}, {st[1]}) s={st[2]} tile={64*st[2]:g}x{32*st[2]:g}")
    for i in ids:
        a, t, bb = box(WORLD[i], st)
        flag = "" if (VX <= bb[0] and bb[2] <= VX + VW and VY <= bb[1] and bb[3] <= VY + VH) else "  <-- CLIPPED"
        print(f"  {i:20s} anchor=({a[0]:6.0f},{a[1]:5.0f}) top=({t[0]:6.0f},{t[1]:5.0f}) "
              f"bbox=({bb[0]:5.0f},{bb[1]:5.0f})-({bb[2]:5.0f},{bb[3]:5.0f})  {bb[2]-bb[0]:4.0f}x{bb[3]-bb[1]:3.0f}{flag}")
    for p in pts:
        x, y = proj(*POINTS[p], 0, st)
        print(f"  {p:20s} point=({x:6.0f},{y:5.0f})")


if __name__ == "__main__":
    import sys
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    S = {
        # name: (scale, anchor world point, screen point)
        "S1": (0.25, (22, 20), (396, 452)),
        "S2": (0.5, (12, 22), (470, 470)),
        "S3": (0.5, (15, 14), (470, 450)),
        "S4": (1.0, (14, 25.5), (500, 470)),
        "S5": (0.625, (23, 21), (470, 430)),
        "S6": (0.75, (24, 27), (500, 440)),
        "S7": (0.75, (37, 18), (560, 430)),
        "S8": (0.4375, (29, 22), (470, 450)),
        "S9a": (1.0, (40.5, 12.6), (430, 470)),
    }
    for name, (s, wp, sp) in S.items():
        if which not in ("all", name):
            continue
        st = station_for(s, wp, sp)
        ids = list(WORLD.keys())
        visible = []
        for i in ids:
            _, _, bb = box(WORLD[i], st)
            if bb[2] > VX and bb[0] < VX + VW and bb[3] > VY and bb[1] < VY + VH:
                visible.append(i)
        report(name, st, visible, [p for p in POINTS])
