"""Per-screen data for the 01.01 screen spec: props, plates, fixed overlays, lines (scratch)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world import WORLD, FIXTURES, box, proj, POINTS, VX, VY, VW, VH  # noqa: E402
from screens import STATIONS, SCENES, SCENE_POINTS, ALL  # noqa: E402

# ------------------------------------------------------------------ extra props (c0, c1, r0, r1, h)
ALL.update({
    "ws-5": ("W5", 15, 17, 17, 19, 0.75), "ws-6": ("W6", 18, 20, 17, 19, 0.75),
    "ws-7": ("W7", 21, 23, 17, 19, 0.75), "ws-8": ("W8", 24, 26, 17, 19, 0.75),
    "cluster-hall": ("cluster hall", 11.25, 26.25, 13.75, 16.25, 0.0),
    "bay-gold-dim": WORLD["bay-gold-dim"],
    "card-fa": ("finance-analysts stack", 16.05, 16.45, 31.55, 31.95, 0.65),
    "card-de": ("data-engineering card", 15.55, 15.95, 31.55, 31.95, 0.65),
    "badge-loose": ("Read gold badge", 15.55, 15.85, 32.15, 32.45, 0.62),
    "cctv-b": ("cctv", 13.9, 14.1, 27.4, 27.6, 1.9), "cctv-s": ("cctv", 22.9, 23.1, 26.9, 27.1, 1.9),
    "cctv-g": ("cctv", 33.9, 34.1, 26.9, 27.1, 1.9),
    "counter-roof": ("counter roof", 36.5, 37.5, 16, 17, 2.0),
    "counter-meter": ("counter meter", 34.5, 34.8, 17.7, 18.0, 0.3),
    "w1-clerks": ("window 1 clerks", 38.2, 38.8, 15.1, 15.9, 0.7),
    "w1-manager": ("window 1 manager", 37.4, 37.9, 15.2, 15.8, 1.0),
    "socket": ("counter socket", 38.95, 39.05, 15.15, 15.35, 0.6),
    "link-mid": ("dashed link midpoint", 33.75, 33.75, 20, 20, 0.0),
    "q5-pt": ("compute stop", 33.4, 33.6, 25.4, 25.6, 0.5),
    "relay-mid": ("relay", 5.5, 5.5, 9.25, 9.25, 0.0),
    "fence-w": ("fence", 0, 0, 12, 12, 0.0),
    "fence-s": ("fence", 30, 30, 40, 40, 0.0),
    "env-ship-new": ("09:00 shipment envelope", 3.65, 4.25, 22.7, 23.3, 0.3),
    "bay-gold-slips": ("gold crates", 30, 35, 22, 26, 1.5),
})
COMPUTE_STATEFUL = {"control-booth", "ws-1", "ws-2", "ws-3", "ws-4", "progress-ring"}
L0 = {"S1", "S9b"}

SCENES["S3"] = SCENES["S3"] + ["cluster-hall", "env-ship", "ws-5", "ws-6", "ws-7", "ws-8"]
SCENES["S5"] = SCENES["S5"] + ["cluster-hall"]
SCENES["S4"] = SCENES["S4"] + ["control-booth", "ws-1"]
SCENES["S6"] = SCENES["S6"] + ["card-fa", "card-de", "badge-loose", "cctv-b", "cctv-s", "cctv-g"]
SCENES["S7"] = SCENES["S7"] + ["counter-meter", "w1-clerks", "w1-manager", "socket"]
SCENES["S1"] = SCENES["S1"] + ["bay-gold-dim", "quarantine-cage"]
SCENES["S9b"] = list(SCENES["S1"])

# role notes for the generated table (default: "focal" for listed objects)
ROLE = {
    ("S1", "head-office"): "context", ("S1", "turnkey-hall"): "context", ("S1", "depot-web"): "context",
    ("S1", "depot-ship"): "context", ("S2", "head-office"): "context", ("S2", "turnkey-hall"): "context",
    ("S2", "change-order-desk"): "context", ("S2", "security-office"): "context",
    ("S3", "planning-office"): "context", ("S3", "bay-shipments-raw"): "context",
    ("S3", "bay-orders-raw"): "context", ("S4", "assembly-floor"): "context (crew at work)",
    ("S4", "landing-lot"): "context", ("S4", "security-office"): "context", ("S4", "belt-1"): "context",
    ("S4", "control-booth"): "context (crew at work)", ("S4", "ws-1"): "context (crew at work)",
    ("S4", "bay-shipments-raw"): "ambient (50%)", ("S4", "ledger-ship"): "ambient (50%)",
    ("S5", "ledger-room"): "context", ("S6", "ledger-room"): "context", ("S7", "tuning-shop"): "context",
    ("S7", "self-building-line"): "context", ("S7", "bay-gold-fact"): "context (the data)",
    ("S7", "bay-gold-dim"): "context", ("S8", "bay-silver"): "context", ("S9a", "service-counter"): "context",
    ("S9a", "queue-lane"): "context",
    ("S3", "ws-5"): "slider ≥ 5", ("S3", "ws-6"): "slider ≥ 6", ("S3", "ws-7"): "slider ≥ 7",
    ("S3", "ws-8"): "slider = 8",
}
NOTE = {
    ("S3", "control-booth"): "lands at 02:04, lifts off at Stop", ("S3", "ws-1"): "lands at 02:04, lifts off at Stop",
    ("S3", "ws-2"): "lands at 02:04, lifts off at Stop", ("S3", "ws-3"): "lands at 02:04, lifts off at Stop",
    ("S3", "ws-4"): "lands at 02:04, lifts off at Stop", ("S3", "progress-ring"): "during boot only",
    ("S3", "cluster-hall"): "draws on at boot, erased at Stop", ("S3", "standby-turnkey"): "lit in the Serverless variant",
    ("S5", "control-booth"): "lifts off at 02:19", ("S5", "ws-1"): "lifts off at 02:19", ("S5", "ws-2"): "lifts off at 02:19",
    ("S5", "ws-3"): "lifts off at 02:19", ("S5", "ws-4"): "lifts off at 02:19", ("S5", "cluster-hall"): "erased at 02:19",
    ("S5", "gold-new"): "forms at 02:19", ("S4", "new-crates"): "dashed until the seal",
    ("S7", "w1-clerks"): "from 08:00:05", ("S7", "w1-manager"): "from 08:00:05",
    ("S8", "gold-stack"): "ghosts at ④ Read", ("S8", "gold-new"): "lids lift at ④ Read",
    ("S6", "badge-loose"): "moves onto the finance-analysts stack at the grant",
}
LEVEL_NAME = {"S1": "L0", "S2": "L1", "S3": "L1", "S4": "L2", "S5": "L1", "S6": "L1", "S7": "L1", "S8": "L1",
              "S9a": "L2", "S9b": "L0"}


def in_frame(bb):
    return bb[2] > VX and bb[0] < VX + VW and bb[3] > VY and bb[1] < VY + VH


def fully_in(bb):
    return bb[0] >= VX and bb[2] <= VX + VW and bb[1] >= VY and bb[3] <= VY + VH


def context_ids(scene):
    st = STATIONS[scene]
    out = []
    pool = list(FIXTURES) + ["landing-lot", "bay-orders-raw", "bay-shipments-raw", "bay-silver", "bay-gold-fact",
                             "bay-gold-dim", "quarantine-cage"]
    if scene not in L0:
        pool += ["belt-1", "belt-2", "merge-point", "qc-gate", "turnstile-bronze", "turnstile-silver",
                 "turnstile-gold", "screen-cfo", "screen-b", "screen-c", "queue-lane", "standby-pad-wh"]
    for i in pool:
        if i in SCENES[scene] or i in COMPUTE_STATEFUL:
            continue
        if in_frame(box(ALL[i], st)[2]):
            out.append(i)
    return out


# ------------------------------------------------------------------ plates
# (anchor, factory, technical, preferred side, when)  factory "" = Technical View only
TOPIC = {
    "visitor-center": ("01 VISITOR CENTER", "Factory Orientation —\nThe Lakehouse · 4 lessons"),
    "ledger-room": ("02 LEDGER ROOM", "Delta Lake & the\nTransaction Log · 5 lessons"),
    "assembly-floor": ("03 ASSEMBLY FLOOR", "Spark Execution\n5 lessons"),
    "planning-office": ("04 PLANNING OFFICE", "Query Execution, Catalyst\n& Photon · 4 lessons"),
    "security-office": ("05 SECURITY OFFICE", "Unity Catalog & Governance\n6 lessons"),
    "conveyor-hall": ("06 CONVEYOR HALL", "Structured Streaming\n3 lessons"),
    "receiving-docks": ("07 RECEIVING DOCKS", "Auto Loader & Ingestion\n3 lessons"),
    "change-order-desk": ("08 CHANGE-ORDER DESK", "Change Data Capture\n4 lessons"),
    "self-building-line": ("09 SELF-BUILDING LINE", "DLT (Lakeflow Spark\nDeclarative Pipelines) · 4 lessons"),
    "dispatch-tower": ("10 DISPATCH TOWER", "Workflows (Lakeflow Jobs)\n4 lessons"),
    "tuning-shop": ("11 TUNING SHOP", "Performance Optimization\n4 lessons"),
    "service-counter": ("12 SERVICE COUNTER", "SQL Warehouses\n4 lessons"),
    "architects-office": ("13 ARCHITECT'S OFFICE", "Architecture Patterns\n4 lessons"),
    "repair-bay": ("14 REPAIR BAY", "Troubleshooting\n5 lessons"),
}
S1_TECH = {
    "visitor-center": "Azure Databricks workspace · contoso-prod\nadb-5839201746381245.5.azuredatabricks.net",
    "ledger-room": "Delta Lake & the\nTransaction Log",
    "assembly-floor": "Compute · none running",
    "planning-office": "Query Execution,\nCatalyst & Photon",
    "security-office": "Unity Catalog",
    "conveyor-hall": "Structured Streaming",
    "receiving-docks": "Auto Loader & Ingestion",
    "change-order-desk": "Change Data Capture",
    "self-building-line": "DLT (Lakeflow Spark\nDeclarative Pipelines)",
    "dispatch-tower": "Workflows (Lakeflow Jobs)",
    "tuning-shop": "Performance Optimization",
    "service-counter": "SQL warehouse contoso-bi\nrunning (1 cluster)",
    "architects-office": "Architecture Patterns",
    "repair-bay": "Troubleshooting",
}
CAMPUS_ORDER = ["head-office", "receiving-docks", "conveyor-hall", "change-order-desk", "visitor-center",
                "dispatch-tower", "planning-office", "assembly-floor", "self-building-line", "tuning-shop",
                "security-office", "ledger-room", "service-counter", "architects-office", "repair-bay"]
PREF = {"head-office": "above", "receiving-docks": "above", "conveyor-hall": "left", "change-order-desk": "left",
        "visitor-center": "below", "dispatch-tower": "above", "planning-office": "right", "assembly-floor": "above",
        "self-building-line": "right", "tuning-shop": "right", "security-office": "below", "ledger-room": "below",
        "service-counter": "below", "architects-office": "right", "repair-bay": "below"}


def campus_plates(scene):
    out = []
    for b in CAMPUS_ORDER:
        if b == "head-office":
            out.append((b, "HEAD OFFICE", "Control plane\n(Databricks-managed)", "above", ""))
            continue
        f = TOPIC[b][0]
        t = S1_TECH[b] if scene == "S1" else TOPIC[b][1]
        out.append((b, f, t, PREF[b], ""))
    out.append(("yard-point", "STORAGE YARD", "ADLS Gen2 · contosolake", "below", ""))
    out.append(("bay-gold-fact", "×412", "×412", "below", "count plate (`count-plate`)"))
    if scene == "S1":
        out.append(("fence-s", "", "Contoso's Azure subscription", "below", "on the south fence"))
    return out


ALL["yard-point"] = ("yard", 23.5, 24.5, 28.5, 29.5, 0.0)
ALL["env-orders-new"] = ("09:05 order envelope", 6.1, 6.7, 20.7, 21.3, 0.6)
ALL["belt-1-mid"] = ("belt 1", 17.5, 18.5, 23.5, 24.5, 0.1)
ALL["belt-2-mid"] = ("belt 2", 27, 28, 23.5, 24.5, 0.1)
ALL["counter-top"] = ("counter", 35, 39, 15, 18, 2.0)

ABFSS = "abfss://landing@contosolake.dfs.core.windows.net/"
PLATES = {
    "S1": campus_plates("S1"),
    "S9b": campus_plates("S9b"),
    "S2": [
        ("depot-web", "WEB STORE", "Source system: web store\n(writes JSON)", "above", ""),
        ("depot-ship", "SHIPPING SYSTEM", "Source system: shipping\n(writes CSV)", "below", ""),
        ("gate-sign", "CONTOSOLAKE", "Storage account contosolake\nADLS Gen2 · Contoso's subscription", "above", ""),
        ("landing-lot", "LANDING LOT", "Container landing", "below", ""),
        ("env-orders", "ORDERS · TUE", ABFSS + "\norders/2026/12/01/", "right", ""),
        ("env-ship", "SHIPMENTS · TUE", ABFSS + "\nshipments/2026/12/01/", "below", ""),
        ("env-orders-new", "ENVELOPE · 10 MB", "orders-20261201-0905.json · 10.1 MB", "above", ""),
        ("env-ship-new", "ENVELOPE · 17 MB", "shipments-20261201-09.csv · 17.2 MB", "below", ""),
        ("bay-orders-raw", "BRONZE · ORDERS RAW", "contoso.bronze.orders_raw", "below", ""),
        ("bay-silver", "SILVER · SHIPMENTS", "contoso.silver.shipments", "below", ""),
        ("bay-gold-fact", "GOLD · SHIPMENTS", "contoso.gold.fact_shipments", "left", ""),
        ("assembly-floor", "ASSEMBLY FLOOR", "No compute running · 0 DBUs", "above", ""),
    ],
    "S3": [
        ("head-office", "HEAD OFFICE", "Control plane\nDatabricks-managed Azure subscription", "right", ""),
        ("head-office", "", "Workspace web app · Jobs scheduler\nCluster manager · Unity Catalog", "below",
         "services list"),
        ("relay-mid", "", "Secure cluster connectivity", "right", "on the relay line"),
        ("fence-w", "", "Contoso's Azure subscription · VNet", "left", "on the west fence"),
        ("turnkey-hall", "TURNKEY HALL", "Serverless compute plane\nDatabricks-managed", "below", ""),
        ("ip-slots", "IP SLOTS", "Subnet IPs · 10 used", "right", ""),
        ("dispatch-tower", "CONTOSO-NIGHTLY", "Lakeflow Job contoso-nightly\nschedule 02:00 daily", "right",
         "the dispatch ticket"),
        ("control-booth", "CONTROL BOOTH", "Driver node\nStandard_E8ds_v4", "above", "while the crew is landed"),
        ("ws-2", "WORKSTATIONS 1–4", "Worker 1–4 · Standard_E8ds_v4\n8 cores", "above",
         "while the crew is landed"),
        ("cluster-hall", "NIGHT CREW", "Job compute · contoso-nightly\nDatabricks Runtime (LTS)", "below",
         "while the crew is landed"),
        ("slab-meter", "METER", "DBUs (job compute)", "left", ""),
        ("landing-lot", "LANDING LOT · 312", "Container landing · 312 files", "below", ""),
    ],
    "S4": [
        ("bay-orders-raw", "BRONZE · ORDERS RAW", "contoso.bronze.orders_raw\nDelta table · managed by Unity Catalog",
         "below", "what-if: BRONZE · ORDERS RAW · NO LEDGER / Plain Parquet folder (no _delta_log)"),
        ("ledger-orders", "LEDGER · v731", "_delta_log/ · v731", "left", "v730 before the seal"),
        ("reader-bot", "TABLE v731 · 4,380 FILES", "Snapshot · version 731 · 4,380 files", "left",
         "v730 · 4,374 before the seal"),
        ("new-crates", "6 NEW CRATES\nCOMMITTED IN v731", "part-00000-3f9c…-c000.zstd.parquet\n102 MB each · 612 MB in total",
         "right", "before the seal, Factory line 2 reads NOT IN THE LEDGER YET"),
        ("old-stack", "×4,374", "×4,374", "above", "count plate (`count-plate`)"),
        ("bay-shipments-raw", "BRONZE · SHIPMENTS RAW", "contoso.bronze.shipments_raw", "above", "ambient, 50%"),
    ],
    "S5": [
        ("bay-orders-raw", "BRONZE · ORDERS RAW", "contoso.bronze.orders_raw\nBronze: raw, as delivered", "above", ""),
        ("bay-shipments-raw", "BRONZE · SHIPMENTS RAW", "contoso.bronze.shipments_raw", "above", ""),
        ("belt-1-mid", "BELT 1", "Task build_silver\ndedupe + join orders + quality rule", "above", ""),
        ("qc-gate", "QC GATE · DIVERT",
         "Data-quality rule · ship_date IS NOT NULL\nfailing rows → silver.shipments_quarantine", "below", ""),
        ("quarantine-cage", "SILVER · QUARANTINE", "contoso.silver.shipments_quarantine", "below", ""),
        ("bay-silver", "SILVER · SHIPMENTS", "contoso.silver.shipments\nSilver: cleaned and conformed", "below", ""),
        ("belt-2-mid", "BELT 2", "Task build_gold\nappend to fact table", "above", ""),
        ("bay-gold-fact", "GOLD · SHIPMENTS", "contoso.gold.fact_shipments\nGold: business-ready", "below", ""),
        ("bay-gold-dim", "GOLD · REGIONS", "contoso.gold.dim_region", "left", ""),
        ("slab-meter", "ASSEMBLY FLOOR", "Job cluster terminated · 0 DBUs", "left",
         "after 02:19 (while running: METER / DBUs (job compute))"),
    ],
    "S6": [
        ("security-office", "SECURITY OFFICE", "Unity Catalog", "above", ""),
        ("turnstile-bronze", "BRONZE DOOR", "Privilege check\nUSE CATALOG → USE SCHEMA → SELECT", "right", ""),
        ("turnstile-silver", "SILVER DOOR", "Privilege check\nUSE CATALOG → USE SCHEMA → SELECT", "below", ""),
        ("turnstile-gold", "GOLD DOOR", "Privilege check\nUSE CATALOG → USE SCHEMA → SELECT", "above", ""),
        ("badge-desk", "FINANCE-ANALYSTS · 12\nDATA-ENGINEERING\nREAD GOLD BADGE",
         "Group finance-analysts (Microsoft Entra ID)\nGroup data-engineering\nRead gold: USE CATALOG contoso;\n"
         "USE SCHEMA, SELECT contoso.gold",
         "left", "the desk's three items, top to bottom"),
    ],
    "S7": [
        ("counter-top", "SERVICE COUNTER", "SQL warehouse contoso-bi\nServerless · Small · Photon", "above", ""),
        ("windows", "WINDOWS 1–3", "Cluster 1, 2, 3 (max 3)\nAuto-stop after 10 min idle", "right", ""),
        ("w1-clerks", "CLERKS · MANAGER", "Workers (Photon) · Driver", "below", "once Window 1 opens"),
        ("standby-pad-wh", "STANDBY PAD", "Serverless warm capacity", "left", ""),
        ("screen-cfo", "DELIVERY PERFORMANCE", "Power BI · Delivery Performance\nDirectQuery", "above", ""),
        ("queue-lane", "QUEUE", "Queued queries", "below", ""),
        ("bay-gold-fact", "GOLD · SHIPMENTS", "contoso.gold.fact_shipments", "below", ""),
        ("answer-rack", "ANSWER RACK", "Query result cache", "left", ""),
        ("stockroom", "STOCKROOM", "Disk cache (local SSD)", "below", ""),
        ("counter-meter", "METER", "DBUs (serverless SQL)", "left", ""),
        ("link-mid", "", "Reads Delta tables in ADLS through Unity Catalog", "below", "on the dashed link"),
    ],
    "S8": [
        ("security-office", "SECURITY OFFICE", "Unity Catalog", "above", ""),
        ("bay-gold-fact", "GOLD · SHIPMENTS", "contoso.gold.fact_shipments", "below", ""),
        ("service-counter", "SERVICE COUNTER", "SQL warehouse contoso-bi", "below", ""),
        ("screen-cfo", "DELIVERY PERFORMANCE", "Power BI", "right", ""),
        ("answer-rack", "ANSWER RACK", "Query result cache", "left", ""),
        ("windows", "", "Warehouse driver\nparse → analyze → optimize → plan", "right", "stop ① label"),
        ("gold-stack", "", "Packing slip (an old crate)\nship_date 2025-06-03 … 2025-06-05", "left", "from ④ Read"),
        ("gold-new", "", "Packing slips (the 2 new crates)\nship_date 2026-12-01 … 2026-12-01", "below", "from ④ Read"),
        ("q5-pt", "", "region_id · ship_date · is_late\n3 of 22 columns", "below", "vector strips, from ⑤ Compute"),
    ],
    "S9a": [
        ("screen-cfo", "DELIVERY PERFORMANCE", "Power BI report", "left", ""),
        ("service-counter", "SERVICE COUNTER", "SQL warehouse contoso-bi", "above", ""),
    ],
}

# ------------------------------------------------------------------ fixed overlays and callouts
# id: (x0, y0, x1, y1, views, description)
FIXED = {
    "S1": {
        "question-card": (520, 180, 904, 320, "both", "`question-card` callout, leader to the CFO puck (later the held token)"),
        "inspect-lens": (678, 324, 918, 564, "both", "docked `inspect-lens` (240 px) showing the dashboard"),
        "lens-caption": (718, 572, 878, 612, "both", "label plate for the screen in the lens (two lines)"),
        "coach-mark": (415, 140, 559, 172, "both", "coach mark \"Flip me anytime.\" (first run only)"),
    },
    "S2": {},
    "S3": {
        "check-caption": (64, 508, 248, 532, "both", "`check-ring` caption \"312 files · untouched\" (after Stop)"),
    },
    "S4": {
        "delta-log-listing": (72, 236, 377, 360, "technical", "`_delta_log/` listing callout, leader to the ledger"),
        "commit-json": (56, 504, 462, 676, "technical", "commit JSON code overlay (after the seal)"),
    },
    "S5": {
        "run-strip": (184, 146, 552, 202, "both", "`run-strip` (header row + 3 segments of 120 × 36)"),
        "check-caption": (686, 450, 870, 474, "both", "`check-ring` caption \"6 tables · all here\" (at 02:19)"),
        "held-rows": (56, 480, 236, 572, "both", "held-rows card beside the quarantine cage (Show held rows on)"),
    },
    "S6": {
        "directory": (56, 480, 256, 688, "both", "`campus-directory` callout, leader to the board"),
        "audit-row": (272, 528, 555, 600, "technical", "`system.access.audit` row callout"),
        "grant-sql": (272, 612, 634, 720, "technical", "GRANT code overlay (after the drop)"),
        "column-lineage": (560, 160, 894, 232, "technical", "column-lineage callout (Column lineage on)"),
    },
    "S7": {
        "size-plate": (474, 252, 718, 276, "both", "`size-plate` on the counter's roof line (244 × 24)"),
        "connection": (228, 640, 662, 680, "technical", "connection plate, after the plug connects; leader to the socket"),
    },
    "S8": {
        "plan-cards": (650, 160, 910, 322, "both", "plan-card tree, 4 cards stacked bottom-up"),
        "stop2-callout": (56, 200, 439, 288, "technical", "stop ② Unity Catalog callout, leader to the badge desk"),
        "sql-bubble": (56, 560, 440, 700, "technical", "the held question card (asked) showing its SQL, leader to the token"),
    },
    "S9a": {
        "inspect-lens": (560, 260, 840, 540, "both", "docked `inspect-lens` (280 px) showing the dashboard"),
    },
    "S9b": {},
}
NONBLOCK = {("S5", "held-rows")}


def marker_center(scene, x, y):
    return (x, y - 16) if scene in L0 else (x, y - 22)


MARKER_D = {"L0": 18, "L1": 22}
S9_TAGS = {  # Technical-only real-name tags beside route markers ②–⑧ (side, text)
    "m2-storage": ("right", "ADLS Gen2"), "m3-assembly": ("right", "Job compute"),
    "m4-ledger": ("right", "Delta Lake"), "m5-refinery": ("right", "Lakeflow Job"),
    "m6-security": ("right", "Unity Catalog"), "m7-counter": ("left", "SQL warehouse"),
    "m8-showroom": ("right", "Power BI"),
}


def marker_tags():
    st = STATIONS["S9b"]
    out = {}
    for p, (side, text) in S9_TAGS.items():
        x, y = proj(*POINTS[p], 0, st)
        cx, cy = marker_center("S9b", x, y)
        w = int(round(len(text) * 6.6 + 8))
        if side == "right":
            r = (round(cx + 12), round(cy - 8), round(cx + 12 + w), round(cy + 8))
        else:
            r = (round(cx - 12 - w), round(cy - 8), round(cx - 12), round(cy + 8))
        out[p] = (r, text)
    return out


# ------------------------------------------------------------------ lines (world polylines)
ROUTE = ["m1-you-are-here", "west-gate", "m2-storage", "m3-assembly", "m4-ledger", "m5-refinery", "m6-security",
         "m7-counter", "m8-showroom"]
QROUTE = ["q6-return", "q1-counter", "q2-badge", "q3-plan", "q4-read", "q5-compute", "q3-plan", "q6-return"]
RELAY = [(-5, 3.5), (0, 6.5), (11, 12)]
FENCE = [(0, 0), (44, 0), (44, 40), (0, 40)]
LINES = {
    "S1": [("`campus-fence` corners (NW, NE, SE, SW)", FENCE, "1.25 px machine-edge fence; gaps at both gates"),
           ("`relay-line` (dim)", RELAY, "1.5 px `navy-300`, dashed 4/3, 50% opacity"),
           ("Route preview (① → west gate → ②…⑧)", [POINTS[p] for p in ROUTE], "2 px ink, dashed 4/3"),
           ("Ambient cart path (WEB STORE → west gate → landing lot)", [(-6, 17), (0, 21), (5, 21)],
            "unpainted; carts at 50%")],
    "S2": [("`relay-line` (dim)", RELAY, "1.5 px `navy-300`, dashed 4/3, 50% opacity"),
           ("Order-cart path", [(-6, 17), (-1, 21), (0, 21), (5, 21)], "carts travel; no line drawn"),
           ("Shipment-cart path", [(-6, 24), (-1, 23), (0, 22), (3.5, 23)], "carts travel; no line drawn"),
           ("Dashed slab outline (where a cluster could land)", [(11.25, 13.75), (26.25, 13.75), (26.25, 16.25),
                                                                 (11.25, 16.25)], "`dashed-outline`, `navy-300`")],
    "S3": [("`relay-line` (active)", RELAY, "1.5 px `navy-300`, dashed 4/3, dots travel"),
           ("West `campus-fence` (north of the gate)", [(0, 0), (0, 19.5)], "fence, with the IP post at r 6.4–6.6"),
           ("Serverless secure link (Serverless only)", [(-4, 7.5), (1, 19)], "1.5 px dashed ink, draws on 600 ms"),
           ("`cluster-hall` outline", [(11.25, 13.75), (26.25, 13.75), (26.25, 16.25), (11.25, 16.25)],
            "dashed 4/3 while starting, solid when ready; grows to r 19.25 with 5–8 workers")],
    "S4": [("Write lane (`yard-lane`)", [(11.5, 20), (11.5, 25.5), (12.5, 25.5)], "1 t painted dashed lane"),
           ("Bot path (lane → bay)", [(11.5, 20.2), (11.5, 25.5), (13.5, 26)], "`dur-travel`")],
    "S5": [("`cluster-hall` outline (until 02:19)", [(11.25, 13.75), (26.25, 13.75), (26.25, 16.25),
                                                     (11.25, 16.25)], "solid; erases at 02:19"),
           ("Belt 1 center line (records ride here)", [(16.5, 24), (21, 24)], "belt surface, r 24"),
           ("Belt 2 center line", [(25.5, 24), (30, 24)], "belt surface, r 24"),
           ("QC divert path (gate → cage)", [(19.75, 24.75), (19.75, 25.5)], "arm swing, 240 ms")],
    "S6": [("`lineage-thread` gold → silver (02:19)", [(32.5, 24), (23, 24)], "`gov/thread`, arc 1 t high"),
           ("`lineage-thread` silver → bronze.orders_raw (02:11)", [(23, 24), (14, 25.5)], "`gov/thread`, arc 1 t"),
           ("`lineage-thread` silver → bronze.shipments_raw (02:11)", [(23, 24), (14, 21.75)],
            "`gov/thread`, arc 1 t"),
           ("CFO walk to the gold door", [(16, 29.2), (16, 28.6), (34, 28.6), (34, 27.6)], "walkway, `dur-travel`"),
           ("CFO walk to the bronze door", [(16, 29.2), (14, 28.6), (14, 28.1)], "walkway, `dur-travel`"),
           ("CFO walk to the silver door", [(16, 29.2), (16, 28.6), (23, 28.6), (23, 27.6)], "walkway")],
    "S7": [("Dashed link counter → gold bay", [(35, 18), (32.5, 22)], "1.5 px ink, dashed 4/3"),
           ("Power BI plug cable (after connecting)", [(40.5, 12.1), (39.5, 13.5), (39, 15.25)],
            "1.5 px machine-edge cable")],
    "S8": [("Query route: screen → ① → ② → ③ → ④ → ⑤, then back via ③ to ⑥", [POINTS[p] for p in QROUTE],
            "2 px ink dashed 4/3 (planned); 3 px lava trail where traveled"),
           ("Dashed link counter → gold bay", [(35, 18), (32.5, 22)], "1.5 px ink, dashed 4/3")],
    "S9a": [],
    "S9b": [("`campus-fence` corners (NW, NE, SE, SW)", FENCE, "as Screen 1"),
            ("`relay-line` (dim)", RELAY, "as Screen 1"),
            ("Route trail (① → west gate → ②…⑧)", [POINTS[p] for p in ROUTE], "3 px `lava-500` solid trail")],
}


def line_points(scene, pts):
    st = STATIONS[scene]
    return [proj(c, r, 0, st) for c, r in pts]
