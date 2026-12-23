"""Teaching panel, control panel, and stepper data for the 01.01 screen spec (scratch)."""
import io, os
import re

SB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "storyboards", "01-01-factory-tour.md")
TEXT = io.open(SB, encoding="utf-8").read().replace("\r\n", "\n")


def scene_block(n):
    start = TEXT.index(f"### Scene {n} ·")
    end = TEXT.index("### Scene", start + 10) if n < 9 else TEXT.index("## Section 3")
    return TEXT[start:end]


def section(n, name):
    b = scene_block(n)
    s = b.index(f"#### {name}")
    e = b.find("\n#### ", s + 5)
    return b[s:e if e > 0 else len(b)].strip("\n")


def panel_quote(n):
    sec = section(n, "Teaching Panel")
    lines = [l for l in sec.split("\n") if l.startswith(">")]
    return "\n".join(lines)


def facts(n):
    sec = section(n, "Metrics")
    rows = re.findall(r"^\| (?!Facts tile|---)(.+?) \| (.+?) \|$", sec, flags=re.M)
    mini = re.search(r"\*\*Facts mini:\*\* \"(.+?)\"", sec).group(1)
    log = re.findall(r"^  - `(.+?)`$", sec, flags=re.M)
    return rows, mini, log


def header_line(n):
    b = scene_block(n)
    return re.search(r"^\*\*(Step \d of 9 · .+?)\*\*$", b, flags=re.M).group(1)


# ------------------------------------------------------------------ text metrics (DM Sans estimates)
NARROW = set("iljtfr.,'’:;!|()[] ")
WIDE = set("mwMW—")


def tw(s, px, bold=False):
    w = 0.0
    for ch in s:
        if ch == " ":
            w += 0.26
        elif ch in NARROW:
            w += 0.30
        elif ch in WIDE:
            w += 0.82
        elif ch.isupper():
            w += 0.64
        elif ch.isdigit():
            w += 0.56
        else:
            w += 0.53
    return w * px * (1.04 if bold else 1.0)


def wrap(text, px, width, bold=False):
    words = text.split(" ")
    lines, cur = [], ""
    for wd in words:
        trial = (cur + " " + wd).strip()
        if tw(trial, px, bold) <= width or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)
    return lines


def plain(md):
    return re.sub(r"\*\*|`", "", md)


# ------------------------------------------------------------------ panel model
KIND_CHIP = {"Setup": "Setup", "Mechanism": "Mechanism", "Predict": "Predict", "Inspect": "Inspect",
             "Recap": "Recap"}
CHIPS = {
    1: ["Azure Databricks", "workspace", "SQL query", "Power BI"],
    2: ["ADLS Gen2", "storage account", "container", "abfss:// path", "JSON", "CSV"],
    3: ["control plane", "classic compute", "serverless", "driver", "worker", "core", "DBU", "Lakeflow Jobs"],
    4: ["Delta Lake", "Parquet", "_delta_log", "commit", "version", "checkpoint"],
    5: ["medallion", "bronze", "silver", "gold", "job task", "data-quality rule", "quarantine table"],
    6: ["Unity Catalog", "metastore", "catalog.schema.table", "Entra ID group", "GRANT", "lineage", "audit log"],
    7: ["SQL warehouse", "serverless", "Photon", "cluster", "auto-stop", "DirectQuery", "result cache"],
    8: ["query profile", "credential vending", "file statistics", "data skipping", "Photon"],
    9: ["lakehouse", "ADLS Gen2", "job compute", "Delta Lake", "Unity Catalog", "SQL warehouse", "Power BI"],
}


def chip_rows(chips, width=394):
    rows, cur, x = [], [], 0
    for c in chips:
        w = round(len(c) * 7.2 + 16)
        if cur and x + 8 + w > width:
            rows.append(cur)
            cur, x = [], 0
        cur.append((c, w))
        x = x + (8 if x else 0) + w
    if cur:
        rows.append(cur)
    return rows


def parse_panel(n):
    q = panel_quote(n)
    body = [l[1:].strip() if l.startswith("> ") or l == ">" else l for l in q.split("\n")]
    paras, cur = [], []
    for l in body:
        if l == "":
            if cur:
                paras.append(cur)
            cur = []
        else:
            cur.append(l)
    if cur:
        paras.append(cur)
    head = paras.pop(0)
    step_line = head[-1] if len(head) > 1 else None
    if step_line is None:
        step_line = paras.pop(0)[0]
    m = re.match(r"\*\*\[(.+?)\]\*\* \*\*(.+?)\*\*", step_line)
    kind, title = m.group(1), m.group(2)
    blocks = []
    for p in paras:
        first = p[0]
        if first.startswith("**Predict:**"):
            q_ = first[len("**Predict:**"):].strip()
            blocks.append(("predict", q_, [x[2:] for x in p[1:]]))
        elif first.startswith("**Reveal:**"):
            blocks.append(("reveal", " ".join(p)[len("**Reveal:**"):].strip()))
        elif re.match(r"\*\*(Tip|Note|Watch for|Real name)\*\* — ", first):
            mm = re.match(r"\*\*(.+?)\*\* — (.*)", " ".join(p))
            blocks.append(("note", mm.group(1), mm.group(2)))
        elif first.startswith("**Recap** — "):
            blocks.append(("recap", " ".join(p)[len("**Recap** — "):]))
        elif re.match(r"\d\. ", first):
            blocks.append(("list", [re.sub(r"^\d\. ", "", x) for x in p]))
        else:
            blocks.append(("para", " ".join(p)))
    return kind, title, blocks


def panel_layout(n, technical=False):
    """Return rows (block, content summary, style, y_top, height) for the canonical end state."""
    kind, title, blocks = parse_panel(n)
    rows = [("Overline", "01 · FACTORY ORIENTATION · overflow menu ⋯ (24 px) at x 1360", "`overline` `text/secondary`",
             104, 16),
            ("Lesson title", "Factory Tour: The Life of a Query", "`h2` `text/primary`", 124, 32),
            ("Position", f"Step {n} of 9", "`body-s` `text/secondary`", 160, 20),
            ("Divider", "1 px, x 990–1384", "`border/subtle`", 196, 1),
            ("Step chip", f"[{kind}] (16 px {kind.lower()} icon + label)", f"chip, {kind} tone, 24 high", 213, 24)]
    tl = wrap(title, 20, 394, bold=True)
    rows.append(("Step title", title, "`h3` `text/primary`", 245, 28 * len(tl)))
    y = 245 + 28 * len(tl)
    if technical:
        cr = chip_rows(CHIPS[n])
        y += 12
        for i, r in enumerate(cr):
            rows.append((f"Real-name chips, row {i + 1}", " · ".join(c for c, _ in r),
                         f"chips, `mono-s`, {kind} tone, 24 high", y, 24))
            y += 24 + 8
        y -= 8
    y += 20
    first = True
    for b in blocks:
        if b[0] == "para":
            if not first:
                y += 12
            lines = wrap(plain(b[1]), 18, 394)
            rows.append(("Body paragraph", b[1], "`body-l` `text/primary`", y, 28 * len(lines)))
            y += 28 * len(lines)
            first = False
        elif b[0] == "list":
            y += 12
            h = 0
            for item in b[1]:
                h += 28 * len(wrap(plain(item), 18, 394 - 28))
                h += 8
            h -= 8
            rows.append(("Numbered list", f"{len(b[1])} items (28 px hanging indent)", "`body-l`", y, h))
            y += h
        elif b[0] == "predict":
            y += 32
            qlines = wrap(plain(b[1]), 16, 394 - 32, bold=True)
            h = 16 + 16 + 4 + 24 * len(qlines) + 12
            for o in b[2]:
                h += max(40, 8 + 24 * len(wrap(o, 16, 394 - 32 - 24)) + 8) + 8
            h += 4 + 36 + 16
            rev = [x for x in blocks if x[0] == "reveal"]
            rh = 0
            if rev:
                rh = 12 + 1 + 12 + 16 + 4 + 24 * len(wrap(plain(rev[0][1]), 16, 394 - 32))
                if n == 8:
                    rh += 12 + 36
            rows.append(("Action card · Predict", f"question + {len(b[2])} options + Lock in; reveal inside after lock-in",
                         "card `surface/raised`, 1 px `border/default`, `radius-3`, 16 padding", y, h + rh))
            y += h + rh
        elif b[0] == "reveal":
            continue
        elif b[0] == "recap":
            y += 32
            h = 16 + 16 + 4 + 24 + 12 + 32 + 8 + 32 + 12 + 20 + 16
            rows.append(("Action card · Recap check", b[1] + " + 6 chips (2 rows) + counter",
                         "card `surface/raised`, 16 padding", y, h))
            y += h
            y += 12
            hu = 16 + 16 + 8 + 24 + 4 + 20 + 12 + 36 + 16
            rows.append(("Action card · Up next", "01.02 · Warehouse, Lake, Lakehouse · 8 steps + Replay the tour",
                         "card `surface/raised`, 16 padding", y, hu))
            y += hu
        elif b[0] == "note":
            y += 32
            lines = wrap(plain(b[2]), 14, 394 - 16)
            h = 16 + 4 + 20 * len(lines)
            rows.append((f"Note callout · {b[1]}", b[2], "3 px left rule (step-kind tone), `overline` + `body-s`", y, h))
            y += h
    # facts
    y += 32
    rows.append(("Facts header", "SIMULATED · CONTOSO", "`overline` `text/secondary`", y, 16))
    y += 16 + 8
    tiles, mini, log = facts(n)
    tall = any(phrase(n, i) for i in range(len(tiles)))
    th_top = 100 if any(phrase(n, i) for i in (0, 1)) else 88
    th_bot = 100 if any(phrase(n, i) for i in (2, 3)) else 88
    rows.append(("Facts tiles, row 1", f"{tiles[0][0]} · {tiles[1][0]}", "2 tiles, 191 × " + str(th_top) +
                 ", `radius-3`, gap 12", y, th_top))
    y += th_top + 12
    rows.append(("Facts tiles, row 2", f"{tiles[2][0]} · {tiles[3][0]}", "2 tiles, 191 × " + str(th_bot), y, th_bot))
    y += th_bot
    y += 32
    rows.append(("Factory log header", f"FACTORY LOG · Show all ({len(log)}) link right-aligned", "`overline` + `label` link",
                 y, 16))
    y += 16 + 8
    shown = log[-3:]
    h = 0
    for l in shown:
        h += 20 * len(wrap(l, 14, 394 - 92)) + 6
    h -= 6
    rows.append(("Factory log lines", f"last {len(shown)} of {len(log)}", "`mono-s` time · glyph · `body-s` text", y, h))
    y += h
    rows.append(("End of content", "", "24 px bottom padding before the footer", y + 24, 0))
    return rows


PHRASE = {  # facts tiles whose value is a phrase (body 600, up to two lines)
    1: {0, 1, 2, 3}, 2: {2, 3}, 3: {0, 2}, 4: {3}, 5: set(), 6: {0, 1, 2}, 7: {0, 3}, 8: {0}, 9: {2},
}


def phrase(n, i):
    return i in PHRASE.get(n, set())


def panel_md(n, technical=False):
    rows = panel_layout(n, technical)
    out = ["| Block | Content | Style | y top | Height |", "|---|---|---|---|---|"]
    for b, c, s, y, h in rows:
        c = c.replace("|", "\\|")
        out.append(f"| {b} | {c} | {s} | {y} | {h} |")
    return "\n".join(out)


# ------------------------------------------------------------------ control panel
ROWH = {"button": 36, "large": 44, "switch": 36, "segmented": 52, "slider": 48, "tray": 64, "link": 20}
CONTROLS = {
    1: [("button", "Ask the question", "Plays the task: the card drops onto the screen (same as Show me)")],
    2: [("switch", "Show yesterday's tables", "Off (default): the bays stay dimmed at 40% saturation; On: full saturation"),
        ("button", "Skip to 23:59", "Jumps the day to its end state; counters roll once")],
    3: [("segmented", "WHERE DOES THE CREW COME FROM? · Classic | Serverless", "Classic (default)"),
        ("large", "Stop compute ⇄ Start compute", "Big switch; disabled until the Predict answer is locked in"),
        ("slider", "Workers · 2–8 · readout \"4 workers · 32 slots\"", "Default 4; steps of 1"),
        ("link", "▷ Show me", "Plays the Stop for the learner")],
    4: [("button", "Write files", "Step 1 of the two-step commit"),
        ("large", "Seal the commit", "Step 2; wax-seal glyph; disabled until the files are written"),
        ("button", "Read now", "The reader reads at that moment"),
        ("segmented", "WHAT-IF · LEDGER · On | Off", "On (default, real world)"),
        ("link", "▷ Show me", "Plays write + seal")],
    5: [("button", "Run the refinery", "Plays the step (same as ▶)"),
        ("link", "Skip to 02:19", "Jumps to the end state"),
        ("switch", "Show held rows", "Off (default); On opens the quarantine cage"),
        ("tray", "BAD DELIVERY · 2 items: malformed record (empty date) · duplicate record (key 7)",
         "Drag sources for the two explorations")],
    6: [("segmented", "TRY A DOOR · Bronze | Silver | Gold", "No default; choosing walks the CFO"),
        ("segmented", "IDENTITY · Finance analysts | Data engineering", "Finance analysts (default)"),
        ("switch", "Show lineage", "On (default)"),
        ("switch", "Column lineage", "Off (default)"),
        ("link", "▷ Show me", "Plays the grant drag")],
    7: [("button", "Open the counter", "Starts the warehouse (it also starts at the first query)"),
        ("button", "Send 20 analysts", "Preset: slider to 20"),
        ("slider", "Concurrent users · 0–40 · readout \"5 users\"", "Timeline-driven 1 → 38 → 5 unless grabbed"),
        ("switch", "Auto-stop", "On (default)"),
        ("link", "▷ Show me", "Plays the plug connection")],
    8: [("button", "Send the query", "Becomes \"Run it again\" after the first answer"),
        ("segmented", "WHAT-IF · PACKING · Clustered by date | Random", "Clustered by date (default)")],
    9: [("button", "See the whole factory", "View control: camera pulls back to L0 (becomes \"Back to the answer\")"),
        ("button", "Replay the route", "Redraws the lava trail (L0 only)"),
        ("button", "Replay the answer", "Replays bars and headline"),
        ("link", "▷ Show me", "Plays the six recap drops")],
}


def control_height(n):
    return 12 + 16 + sum(8 + ROWH[t] for t, _, _ in CONTROLS[n]) + 12


def controls_md(n):
    h = control_height(n)
    top = 780 - h
    out = [f"Control panel rect: x 670–926, y {top}–780 (256 × {h}); `surface/raised`, 1 px `border/default`, "
           f"`radius-3`, `e1`; 12 px padding; header \"CONTROLS\" (`overline`, `text/secondary`) at y {top + 12}.", "",
           "| Row | Type · height | Label and options | y top | Default and behavior |", "|---|---|---|---|---|"]
    y = top + 12 + 16
    for i, (t, label, note) in enumerate(CONTROLS[n], 1):
        y += 8
        out.append(f"| {i} | {t} · {ROWH[t]} | {label.replace('|', '\\|')} | {y} | {note.replace('|', '\\|')} |")
        y += ROWH[t]
    return "\n".join(out)


# ------------------------------------------------------------------ stepper
LABELS = ["Arrival", "Storage", "Compute", "Delta", "Transform", "Govern", "Serve", "Query", "Insights"]
TIMES = ["WED 08:14", "TUE", "02:00", "02:04", "02:06", "07:30", "08:00", "08:15", "08:15:01"]
SEG_X = [281, 366, 436, 506, 576, 646, 716, 786, 856]


def stepper_md(n):
    out = ["| Segment | x | Label · sim time | State |", "|---|---|---|---|"]
    for i in range(9):
        k = i + 1
        state = "Visited: lava-filled ring with ✓, progress line filled" if k < n else (
            "**Current:** 2 px `lava-500` ring, label 600 with 2 px lava underline, 4 px scrubber with beat ticks"
            if k == n else "Upcoming: 1 px outlined ring, `text/secondary`, empty progress line")
        out.append(f"| {k} | {SEG_X[i]}–{SEG_X[i] + 70} | {LABELS[i]} · {TIMES[i]} | {state} |")
    return "\n".join(out)


def scroll_md(n, technical=False):
    rows = panel_layout(n, technical)
    cards = [r for r in rows if r[0].startswith("Action card")]
    last = cards[-1]
    bottom = last[3] + last[4]
    off = max(0, bottom + 24 - 780)
    first = cards[0]
    return (f"scroll offset {off} px: the {first[0].split(' · ')[1]} card spans y {first[3] - off}–"
            f"{first[3] + first[4] - off} on screen" +
            (f" and the {last[0].split(' · ')[1]} card y {last[3] - off}–{bottom - off}" if last is not first else ""))
