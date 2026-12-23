"""Assemble docs/screens/01-01-factory-tour.md from hand-written parts + generated tables (scratch)."""
import io
import os
import re
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import spec_data as D  # noqa: E402
import layout as L  # noqa: E402
import panel as P  # noqa: E402
from screens import STATIONS  # noqa: E402

DIR = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(DIR, "..", "..", "docs", "screens", "01-01-factory-tour.md"))

NAME = {
    "head-office": "`head-office`", "turnkey-hall": "`turnkey-hall`",
    "depot-web": "`source-depot` · WEB STORE", "depot-ship": "`source-depot` · SHIPPING SYSTEM",
    "receiving-docks": "`track-building` · 07 Receiving Docks", "conveyor-hall": "`track-building` · 06 Conveyor Hall",
    "change-order-desk": "`track-building` · 08 Change-Order Desk",
    "visitor-center": "`workspace-office` · 01 Visitor Center", "dispatch-tower": "`dispatch-tower` · 10",
    "planning-office": "`track-building` · 04 Planning Office",
    "assembly-floor": "`track-building` · 03 Assembly Floor (open slab)",
    "self-building-line": "`track-building` · 09 Self-Building Line", "tuning-shop": "`track-building` · 11 Tuning Shop",
    "security-office": "`security-office` · 05", "ledger-room": "`track-building` · 02 Ledger Room",
    "service-counter": "`service-counter` · 12", "showroom": "Showroom floor (zone 12)",
    "architects-office": "`track-building` · 13 Architect's Office", "repair-bay": "`track-building` · 14 Repair Bay",
    "landing-lot": "`landing-lot` · container landing",
    "bay-orders-raw": "`table-bay` · bronze.orders_raw", "bay-shipments-raw": "`table-bay` · bronze.shipments_raw",
    "bay-silver": "`table-bay` · silver.shipments", "bay-gold-fact": "`table-bay` · gold.fact_shipments",
    "bay-gold-dim": "`table-bay` · gold.dim_region",
    "quarantine-cage": "`quarantine-cage` · silver.shipments_quarantine",
    "belt-1": "`conveyor-belt` · Belt 1", "belt-2": "`conveyor-belt` · Belt 2", "merge-point": "`merge-point`",
    "qc-gate": "`qc-gate`", "turnstile-bronze": "`turnstile-gate` · bronze", "turnstile-silver": "`turnstile-gate` · silver",
    "turnstile-gold": "`turnstile-gate` · gold", "control-booth": "`control-booth` + `manager-bot`",
    "ws-1": "`workstation` · Worker 1", "ws-2": "`workstation` · Worker 2", "ws-3": "`workstation` · Worker 3",
    "ws-4": "`workstation` · Worker 4", "ws-5": "`workstation` · Worker 5", "ws-6": "`workstation` · Worker 6",
    "ws-7": "`workstation` · Worker 7", "ws-8": "`workstation` · Worker 8",
    "standby-pad-wh": "`standby-pad` · contoso-bi", "standby-turnkey": "`standby-pad` · Turnkey Hall",
    "queue-lane": "`queue-lane`", "screen-cfo": "`report-screen` · Delivery Performance (CFO)",
    "screen-b": "`report-screen` · analyst B", "screen-c": "`report-screen` · analyst C",
    "ledger-orders": "`ledger` · bronze.orders_raw", "ledger-ship": "`ledger` · bronze.shipments_raw",
    "ledger-silver": "`ledger` · silver.shipments", "ledger-gold": "`ledger` · gold.fact_shipments",
    "ip-slots": "`ip-slots`", "slab-meter": "`power-meter` · Assembly Floor", "gate-sign": "`storage-yard` gate sign",
    "env-orders": "`envelope` stack · ORDERS lane", "env-ship": "`envelope` stack · SHIPMENTS lane",
    "cart-order": "`delivery-cart` · orders", "cart-ship": "`delivery-cart` · shipments",
    "progress-ring": "Boot progress ring (`cluster-hall`)", "reader-bot": "`reader-bot`",
    "old-stack": "`crate` stack · ×4,374", "new-crates": "`crate` × 6 · tonight's write",
    "lane-in": "`yard-lane` · write lane", "gold-stack": "`crate` stack · ×410", "gold-new": "`crate` × 2 · tonight's gold",
    "office-dir": "`campus-directory`", "badge-desk": "`badge-desk`", "audit-board": "`records-board` · audit tape",
    "cfo-door": "`id-card` puck · CFO (start)", "windows": "`counter-window` × 3 + `shutter`s",
    "answer-rack": "`answer-rack`", "stockroom": "`stockroom`", "cfo-puck": "`id-card` puck · CFO",
    "cluster-hall": "`cluster-hall` outline", "card-fa": "`group-stack` · finance-analysts",
    "card-de": "`id-card` · data-engineering", "badge-loose": "`grant-badge` · Read gold",
    "cctv-b": "`cctv` · bronze door", "cctv-s": "`cctv` · silver door", "cctv-g": "`cctv` · gold door",
    "counter-roof": "`size-plate`", "counter-meter": "`power-meter` · Service Counter",
    "w1-clerks": "`photon-bot` × 4 · Window 1", "w1-manager": "`manager-bot` · Window 1",
    "socket": "`service-counter` socket", "link-mid": "Dashed link (counter → gold bay)", "q5-pt": "Stop ⑤ (clerks at the gold bay)", "env-orders-new": "`envelope` · 09:05 order file (sample)",
    "env-ship-new": "`envelope` · 09:00 shipment file (sample)", "belt-1-mid": "`conveyor-belt` · Belt 1",
    "belt-2-mid": "`conveyor-belt` · Belt 2", "counter-top": "`service-counter`", "yard-point": "`storage-yard`",
    "relay-mid": "`relay-line`", "fence-w": "`campus-fence` · west", "fence-s": "`campus-fence` · south",
}
MLABEL = {
    "west-gate": "West gate (waypoint)", "main-gate": "Main gate",
    "m1-you-are-here": "`route-marker` ①", "m2-storage": "`route-marker` ②", "m3-assembly": "`route-marker` ③",
    "m4-ledger": "`route-marker` ④", "m5-refinery": "`route-marker` ⑤", "m6-security": "`route-marker` ⑥",
    "m7-counter": "`route-marker` ⑦", "m8-showroom": "`route-marker` ⑧",
    "q1-counter": "`route-marker` ① Counter", "q2-badge": "`route-marker` ② Badge", "q3-plan": "`route-marker` ③ Plan",
    "q4-read": "`route-marker` ④ Read", "q5-compute": "`route-marker` ⑤ Compute", "q6-return": "`route-marker` ⑥ Return",
}
SCREEN_OF = {"S1": "1 · Arrival", "S2": "2 · Storage", "S3": "3 · Compute", "S4": "4 · Delta", "S5": "5 · Transform",
             "S6": "6 · Govern", "S7": "7 · Serve", "S8": "8 · Query", "S9a": "9 · Insights, answer",
             "S9b": "9 · Insights, whole factory"}
ANCHOR = {"S1": ((22, 20), (396, 452)), "S2": ((5, 22), (290, 386)), "S3": ((15, 14), (490, 460)),
          "S4": ((14, 25.5), (500, 470)), "S5": ((23, 21), (480, 440)), "S6": ((24, 27), (500, 380)),
          "S7": ((37, 18), (560, 390)), "S8": ((29, 22), (470, 450)), "S9a": ((40.5, 12.6), (430, 470)),
          "S9b": ((22, 20), (470, 440))}


def g(v):
    return f"{v:g}".replace("-", "−")


LEGEND_NAMES = {
    "track-building": ("Track building", "Course track (one per track)"), "workspace-office": ("Visitor Center", "Workspace"),
    "security-office": ("Security office", "Unity Catalog"), "service-counter": ("Service counter", "SQL warehouse"),
    "dispatch-tower": ("Dispatch tower", "Lakeflow Jobs"), "head-office": ("Head office", "Control plane"),
    "turnkey-hall": ("Turnkey hall", "Serverless compute plane"), "source-depot": ("Source depot", "Source system"),
    "storage-yard": ("Storage yard", "ADLS Gen2 storage account"), "landing-lot": ("Landing lot", "Landing container"),
    "table-bay": ("Table bay", "Delta table"), "quarantine-cage": ("Quarantine cage", "Quarantine table"),
    "report-screen": ("Report screen", "Power BI report"), "id-card": ("ID puck", "Microsoft Entra ID user"),
    "question-card": ("Question card", "SQL query"), "query-token": ("Query token", "Query"),
    "route-marker": ("Route marker", "Tour stop"), "relay-line": ("Relay line", "Secure cluster connectivity"),
    "campus-fence": ("Fence", "Azure subscription and VNet"), "delivery-cart": ("Delivery cart", "File delivery"),
    "envelope": ("Envelope", "Small file (< 32 MB)"), "yard-lane": ("Lane", "Folder path"),
    "power-meter": ("Meter", "DBU usage"), "conveyor-belt": ("Belt", "Job task"),
    "merge-point": ("Merge point", "Deduplication"), "qc-gate": ("QC gate", "Data-quality rule"),
    "turnstile-gate": ("Turnstile", "Privilege check"), "queue-lane": ("Queue", "Queued queries"),
    "standby-pad": ("Standby pad", "Serverless warm capacity"), "ledger": ("Ledger", "Delta log (_delta_log)"),
    "crate": ("Crate", "Parquet data file"), "reader-bot": ("Reader", "Query reading a snapshot"),
    "ledger-page": ("Ledger page", "Commit"), "checkpoint-sheet": ("Summary sheet", "Delta checkpoint"),
    "bookmark-ribbon": ("Ribbon", "_last_checkpoint"), "packing-slip": ("Packing slip", "File statistics"),
    "ip-slots": ("IP slots", "Subnet IP addresses"), "cluster-hall": ("Cluster hall", "Cluster"),
    "control-booth": ("Control booth", "Driver node"), "manager-bot": ("Manager bot", "Driver"),
    "workstation": ("Workstation", "Worker node"), "worker-bot": ("Worker bot", "Core (task slot)"),
    "clock-tower": ("Clock", "Job schedule"), "dispatch-ticket": ("Dispatch ticket", "Job"),
    "check-ring": ("Check ring", "Verified outcome"), "record": ("Part", "Row"), "run-strip": ("Run strip", "Job run"),
    "campus-directory": ("Directory", "Metastore"), "badge-desk": ("Badge desk", "Permission check"),
    "group-stack": ("Group cards", "Entra ID group"), "grant-badge": ("Badge", "Privilege grant"),
    "cctv": ("Camera", "Audit logging"), "records-board": ("Audit tape", "Audit log (system table)"),
    "lineage-thread": ("Thread", "Lineage"), "counter-window": ("Window", "Warehouse cluster"),
    "shutter": ("Shutter", "Stopped cluster"), "size-plate": ("Size plate", "Warehouse size"),
    "photon-bot": ("Photon clerk", "Photon worker"), "answer-rack": ("Answer rack", "Query result cache"),
    "stockroom": ("Stockroom", "Disk cache"), "result-tray": ("Result tray", "Query result"),
    "escort-pass": ("Escort pass", "Short-lived storage credential"), "plan-card": ("Plan card", "Plan operator"),
    "reference-sheet": ("Reference sheet", "Broadcast table"), "vector-strip": ("Vector strip", "Column batch"),
}
LEGEND_EXTRA = {
    "S1": ["storage-yard", "question-card", "query-token", "route-marker", "relay-line", "campus-fence",
           "delivery-cart"],
    "S2": ["yard-lane", "relay-line", "campus-fence"],
    "S3": ["relay-line", "campus-fence", "clock-tower", "dispatch-ticket", "manager-bot", "worker-bot", "check-ring"],
    "S4": ["ledger-page", "checkpoint-sheet", "bookmark-ribbon", "packing-slip", "worker-bot"],
    "S5": ["record", "run-strip", "manager-bot", "worker-bot", "ledger-page", "check-ring"],
    "S6": ["lineage-thread"],
    "S7": ["size-plate", "query-token", "result-tray"],
    "S8": ["query-token", "route-marker", "question-card", "escort-pass", "plan-card", "reference-sheet",
           "vector-strip", "result-tray", "photon-bot", "manager-bot", "packing-slip"],
    "S9a": ["result-tray"],
    "S9b": ["storage-yard", "route-marker", "relay-line", "campus-fence"],
}


def legend_ids(scene, split=False):
    from world import box
    from screens import ALL
    focal, ctx = [], []
    for i in L.all_ids(scene):
        if not D.in_frame(box(ALL[i], STATIONS[scene])[2]):
            continue
        target = focal if L.is_focal(scene, i) or scene in D.L0 else ctx
        for m in re.findall(r"`([a-z0-9-]+)`", NAME.get(i, "")):
            if m in LEGEND_NAMES and m not in focal and m not in target:
                target.append(m)
    for m in LEGEND_EXTRA.get(scene, []):
        if m not in focal:
            focal.append(m)
    ctx = [m for m in ctx if m not in focal]
    return (focal, ctx) if split else focal


def legend_md(scene):
    focal, ctx = legend_ids(scene, split=True)
    out = (f"**Legend · {len(focal)}** (rows in this order; glyph · factory name / real name): " +
           " · ".join(f"`{i}` {LEGEND_NAMES[i][0]} / {LEGEND_NAMES[i][1]}" for i in focal) + ".")
    if ctx:
        out += (f" **Also in view · {len(ctx)}** (a collapsed group at the bottom of the card): " +
                " · ".join(f"`{i}` {LEGEND_NAMES[i][0]} / {LEGEND_NAMES[i][1]}" for i in ctx) + ".")
    return out


def stations_md():
    rows = ["| Screen | Zoom | Scale s | Tile (px) | Focus fc, fr (lands at 487, 438) | Pinned world point → frame point |",
            "|---|---|---|---|---|---|"]
    for sc, st in STATIONS.items():
        (wc, wr), (sx, sy) = ANCHOR[sc]
        rows.append(f"| {SCREEN_OF[sc]} | {D.LEVEL_NAME[sc]} | {g(st[2])} | {g(64 * st[2])} × {g(32 * st[2])} | "
                    f"{g(st[0])}, {g(st[1])} | ({g(wc)}, {g(wr)}) → ({sx}, {sy}) |")
    return "\n".join(rows)


def fixed_md(scene):
    rows = ["| Overlay | Rect x0, y0 → x1, y1 | Size | Views | What it is |", "|---|---|---|---|---|"]
    for k, (x0, y0, x1, y1, views, desc) in D.FIXED.get(scene, {}).items():
        v = {"both": "Both", "technical": "Technical only", "factory": "Factory only"}[views]
        rows.append(f"| {k} | {x0}, {y0} → {x1}, {y1} | {x1 - x0} × {y1 - y0} | {v} | {desc} |")
    return "\n".join(rows) if len(rows) > 2 else "_None on this screen._"


def build():
    parts = ["part_a.md", "part_s1.md", "part_s2.md", "part_s3.md", "part_s4.md", "part_s5.md", "part_s6.md",
             "part_s7.md", "part_s8.md", "part_s9.md", "part_c.md"]
    text = ""
    for p in parts:
        path = os.path.join(DIR, p)
        if os.path.exists(path):
            text += io.open(path, encoding="utf-8").read().replace("\r\n", "\n").rstrip("\n") + "\n\n"
    framemap = io.open(os.path.join(DIR, "framemap.txt"), encoding="utf-8-sig").read().replace("\r\n", "\n").rstrip("\n")
    subs = {
        "FRAMEMAP": lambda a: "```text\n" + framemap + "\n```",
        "STATIONS": lambda a: stations_md(),
        "OBJECTS": lambda a: L.objects_md(a, NAME),
        "MARKERS": lambda a: L.markers_md(a, MLABEL),
        "LINES": lambda a: L.lines_md(a),
        "PLATES": lambda a: L.plates_md(a, NAME),
        "FIXED": lambda a: fixed_md(a),
        "TAGS": lambda a: L.tags_md(),
        "LEGEND": lambda a: legend_md(a),
        "LEGENDN": lambda a: str(len(legend_ids(a))),
        "CONTROLS": lambda a: P.controls_md(int(a)),
        "PANEL": lambda a: P.panel_md(int(a)),
        "PANELT": lambda a: P.panel_md(int(a), technical=True),
        "COPY": lambda a: P.panel_quote(int(a)),
        "STEPPER": lambda a: P.stepper_md(int(a)),
        "SCROLL": lambda a: P.scroll_md(int(a)),
        "SCROLLT": lambda a: P.scroll_md(int(a), technical=True),
        "LOG": lambda a: "\n".join(f"{i}. `{l}`" for i, l in enumerate(P.facts(int(a))[2], 1)),
        "HEADER": lambda a: P.header_line(int(a)),
    }

    def rep(m):
        key, arg = m.group(1), m.group(2)
        out = subs[key](arg)
        if not out:
            raise SystemExit(f"empty substitution {m.group(0)}")
        return out
    text = re.sub(r"\{\{([A-Z]+)(?::(\w+))?\}\}", rep, text)
    left = re.findall(r"\{\{[^}]+\}\}", text)
    if left:
        raise SystemExit(f"unfilled placeholders: {left}")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    text = text.rstrip("\n") + "\n"
    with io.open(OUT, "w", encoding="utf-8", newline="\r\n") as f:
        f.write(text)
    print("wrote", OUT, len(text.splitlines()), "lines")


if __name__ == "__main__":
    build()
