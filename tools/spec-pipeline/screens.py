"""Final stations, per-screen object lists, position tables and ASCII maps (scratch)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world import WORLD, box, station_for, proj, POINTS, VX, VY, VW, VH  # noqa: E402

STATIONS = {
    "S1": station_for(0.25, (22, 20), (396, 452)),
    "S2": station_for(0.4375, (5, 22), (290, 386)),
    "S3": station_for(0.5, (15, 14), (490, 460)),
    "S4": station_for(1.0, (14, 25.5), (500, 470)),
    "S5": station_for(0.5, (23, 21), (480, 440)),
    "S6": station_for(0.625, (24, 27), (500, 380)),
    "S7": station_for(0.75, (37, 18), (560, 390)),
    "S8": station_for(0.4375, (29, 22), (470, 450)),
    "S9a": station_for(1.0, (40.5, 12.6), (430, 470)),
    "S9b": station_for(0.25, (22, 20), (470, 440)),
}

EXTRA = {  # id: (label, c0, c1, r0, r1, h)
    "slab-meter":      ("power meter", 11.45, 11.75, 18.65, 18.95, 0.3),
    "gate-sign":       ("gate sign", -0.2, 0.2, 18.9, 19.3, 1.2),
    "env-orders":      ("×288 stack", 3, 8.5, 20.6, 21.4, 0.6),
    "env-ship":        ("×24 stack", 3, 4.5, 22.6, 23.4, 0.3),
    "cart-order":      ("order cart", -1.4, -0.6, 20.6, 21.4, 0.5),
    "cart-ship":       ("ship cart", -1.4, -0.6, 22.6, 23.4, 0.5),
    "progress-ring":   ("boot ring", 18.5, 19.5, 15.5, 16.5, 3.0),
    "standby-turnkey": ("standby pad", -7.5, -5.5, 6.5, 8.5, 0.1),
    "reader-bot":      ("reader bot", 11.2, 11.6, 26.15, 26.55, 0.7),
    "old-stack":       ("×4,374 stack", 12, 16, 24, 25, 1.5),
    "new-crates":      ("6 new crates", 13, 16, 25, 27, 0.75),
    "lane-in":         ("lane in", 11.2, 11.8, 20, 25.5, 0.02),
    "gold-stack":      ("×410 stacks", 30, 35, 22, 24.9, 1.5),
    "gold-new":        ("2 new crates", 33, 35, 25, 26, 0.75),
    "ledger-silver":   ("ledger", 21.15, 21.9, 25.1, 25.85, 0.75),
    "ledger-gold":     ("ledger", 30.15, 30.9, 25.1, 25.85, 0.75),
    "ledger-ship":     ("ledger", 12.15, 12.9, 22.1, 22.85, 0.75),
    "office-dir":      ("directory", 14.3, 16.3, 30.2, 30.5, 1.5),
    "badge-desk":      ("badge desk", 15.5, 16.5, 31.5, 32.5, 0.6),
    "audit-board":     ("audit tape", 17.5, 17.8, 30.5, 32, 1.0),
    "cfo-door":        ("CFO puck", 15.8, 16.2, 29.0, 29.4, 0.1),
    "windows":         ("windows 1-3", 38.9, 39.1, 15, 18, 1.5),
    "cfo-puck":        ("CFO puck", 40.3, 40.7, 12.6, 13.0, 0.1),
    "answer-rack":     ("answer rack", 35.5, 36.5, 15.3, 15.8, 1.5),
    "stockroom":       ("stockroom", 35.5, 36.5, 16.4, 17.4, 1.5),
}
ALL = {**WORLD, **EXTRA}

SCENES = {
    "S1": ["head-office", "turnkey-hall", "depot-web", "depot-ship", "receiving-docks", "conveyor-hall",
           "change-order-desk", "visitor-center", "dispatch-tower", "planning-office", "assembly-floor",
           "self-building-line", "tuning-shop", "security-office", "ledger-room", "service-counter",
           "showroom", "architects-office", "repair-bay", "landing-lot", "bay-shipments-raw", "bay-orders-raw",
           "bay-silver", "bay-gold-fact", "screen-cfo", "cfo-puck"],
    "S2": ["depot-web", "depot-ship", "cart-order", "cart-ship", "gate-sign", "landing-lot", "env-orders",
           "env-ship", "bay-shipments-raw", "bay-orders-raw", "bay-silver", "bay-gold-fact", "assembly-floor",
           "slab-meter", "change-order-desk", "head-office", "turnkey-hall", "security-office"],
    "S3": ["head-office", "turnkey-hall", "standby-turnkey", "ip-slots", "dispatch-tower", "planning-office",
           "assembly-floor", "control-booth", "ws-1", "ws-2", "ws-3", "ws-4", "progress-ring", "slab-meter",
           "landing-lot", "env-orders", "bay-shipments-raw", "bay-orders-raw"],
    "S4": ["bay-orders-raw", "old-stack", "new-crates", "ledger-orders", "reader-bot", "lane-in",
           "bay-shipments-raw", "ledger-ship", "assembly-floor", "belt-1", "landing-lot", "security-office"],
    "S5": ["bay-shipments-raw", "bay-orders-raw", "belt-1", "merge-point", "qc-gate", "quarantine-cage",
           "bay-silver", "ledger-silver", "belt-2", "bay-gold-fact", "gold-stack", "gold-new", "ledger-gold",
           "bay-gold-dim", "control-booth", "ws-1", "ws-2", "ws-3", "ws-4", "slab-meter", "ledger-room"],
    "S6": ["security-office", "office-dir", "badge-desk", "audit-board", "cfo-door", "turnstile-bronze",
           "turnstile-silver", "turnstile-gold", "bay-shipments-raw", "bay-orders-raw", "quarantine-cage",
           "bay-silver", "bay-gold-fact", "bay-gold-dim", "ledger-room"],
    "S7": ["service-counter", "windows", "answer-rack", "stockroom", "standby-pad-wh", "showroom", "screen-cfo",
           "screen-b", "screen-c", "cfo-puck", "queue-lane", "bay-gold-fact", "bay-gold-dim", "tuning-shop",
           "self-building-line"],
    "S8": ["security-office", "badge-desk", "turnstile-gold", "bay-gold-fact", "gold-stack", "gold-new",
           "bay-gold-dim", "service-counter", "windows", "answer-rack", "showroom", "screen-cfo", "cfo-puck",
           "queue-lane", "bay-silver"],
    "S9a": ["showroom", "screen-cfo", "screen-b", "screen-c", "cfo-puck", "service-counter", "queue-lane"],
}
SCENES["S9b"] = list(SCENES["S1"])
SCENE_POINTS = {
    "S1": ["west-gate", "main-gate", "m1-you-are-here", "m2-storage", "m3-assembly", "m4-ledger",
           "m5-refinery", "m6-security", "m7-counter", "m8-showroom"],
    "S2": ["west-gate"],
    "S8": ["q1-counter", "q2-badge", "q3-plan", "q4-read", "q5-compute", "q6-return"],
    "S9b": ["west-gate", "main-gate", "m1-you-are-here", "m2-storage", "m3-assembly", "m4-ledger", "m5-refinery",
            "m6-security", "m7-counter", "m8-showroom"],
}


def fmt(v):
    return f"{v:g}"


def table(scene):
    st = STATIONS[scene]
    rows = []
    for i in SCENES[scene]:
        o = ALL[i]
        a, t, bb = box(o, st)
        rows.append(f"| `{i}` | {fmt(o[1])}–{fmt(o[2])}, {fmt(o[3])}–{fmt(o[4])} · h {fmt(o[5])} | "
                    f"{a[0]:.0f}, {a[1]:.0f} | {bb[0]:.0f}–{bb[2]:.0f} × {bb[1]:.0f}–{bb[3]:.0f} |")
    for p in SCENE_POINTS.get(scene, []):
        x, y = proj(*POINTS[p], 0, st)
        c, r = POINTS[p]
        rows.append(f"| point `{p}` | {fmt(c)}, {fmt(r)} | {x:.0f}, {y:.0f} | — |")
    return rows


def ascii_map(scene, overlays):
    W, H = 91, 36
    grid = [[" "] * W for _ in range(H)]

    def put(x, y, s):
        cx, cy = int((x - VX) / 10), int((y - VY) / 20)
        if 0 <= cy < H:
            for k, ch in enumerate(s):
                if 0 <= cx + k < W:
                    grid[cy][cx + k] = ch

    def rect(x0, y0, x1, y1, ch_h="─", ch_v="│"):
        c0, c1 = int((x0 - VX) / 10), int((x1 - VX) / 10)
        r0, r1 = int((y0 - VY) / 20), int((y1 - VY) / 20)
        for c in range(max(c0, 0), min(c1, W - 1) + 1):
            for r in (r0, r1):
                if 0 <= r < H:
                    grid[r][c] = ch_h
        for r in range(max(r0, 0), min(r1, H - 1) + 1):
            for c in (c0, c1):
                if 0 <= c < W:
                    grid[r][c] = ch_v

    st = STATIONS[scene]
    for name, (x0, y0, x1, y1) in overlays.items():
        rect(x0, y0, x1, y1, "═", "║")
        put(x0 + 12, y0 + 12, name[: int((x1 - x0) / 10) - 2])
    placed = []
    for i in SCENES[scene]:
        o = ALL[i]
        a, t, bb = box(o, st)
        label = o[0][:16]
        x, y = a
        tries = 0
        while any(abs(y - py) < 20 and not (x + len(label) * 10 < px or px + pl * 10 < x) for px, py, pl in placed) and tries < 4:
            y += 20
            tries += 1
        if VX <= x < VX + VW and VY <= y < VY + VH:
            put(x - len(label) * 5, y, label)
            placed.append((x - len(label) * 5, y, len(label)))
    for p in SCENE_POINTS.get(scene, []):
        x, y = proj(*POINTS[p], 0, st)
        put(x, y, "◉" + p.split("-")[0][-1] if p[0] in "mq" else "+")
    return ["┌" + "─" * W + "┐"] + ["│" + "".join(r) + "│" for r in grid] + ["└" + "─" * W + "┘"]


PANEL_H = {"S1": 84, "S2": 128, "S3": 236, "S4": 268, "S5": 228, "S6": 276, "S7": 256, "S8": 144,
           "S9a": 200, "S9b": 200}

if __name__ == "__main__":
    which = sys.argv[1:] or list(STATIONS)
    for sc in which:
        st = STATIONS[sc]
        print(f"\n## {sc}  focus=({st[0]}, {st[1]})  s={st[2]}  tile={64*st[2]:g}x{32*st[2]:g}")
        for row in table(sc):
            print(row)
        ov = {"ZONE SIGN": (48, 96, 254, 152), "CLOCK": (48, 160, 160, 192), "TOGGLE": (389, 96, 585, 132),
              "FACTS MINI": (706, 96, 926, 150), "LEGEND": (48, 744, 160, 780),
              "CONTROLS": (670, 780 - PANEL_H[sc], 926, 780)}
        if sc == "S1":
            ov["QUESTION CARD"] = (543, 160, 904, 280)
            ov["LENS"] = (712, 296, 912, 496)
        if sc == "S9a":
            ov["LENS"] = (560, 250, 840, 530)
        for line in ascii_map(sc, ov):
            print(line)
