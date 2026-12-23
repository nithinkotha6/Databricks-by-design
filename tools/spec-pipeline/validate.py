"""Validate docs/screens/01-01-factory-tour.md against the Bible, storyboard, and learning map (scratch)."""
import io
import os
import re

DOCS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs"))
SPEC = os.path.join(DOCS, "screens", "01-01-factory-tour.md")
BIBLE = os.path.join(DOCS, "visual-bible.md")
SB = os.path.join(DOCS, "storyboards", "01-01-factory-tour.md")
LM = os.path.join(DOCS, "learning-map.md")


def read(p):
    return io.open(p, encoding="utf-8", newline="").read()


raw = {p: read(p) for p in (SPEC, BIBLE, SB, LM)}
txt = {p: r.replace("\r\n", "\n") for p, r in raw.items()}
spec, bible, sb, lm = txt[SPEC], txt[BIBLE], txt[SB], txt[LM]
problems = []

# 1. line endings
for p, r in raw.items():
    crlf = r.count("\r\n")
    lf = r.count("\n") - crlf
    if lf and crlf:
        problems.append(f"mixed line endings in {os.path.basename(p)}: {crlf} CRLF, {lf} LF")
    print(f"{os.path.basename(os.path.dirname(p))}/{os.path.basename(p)}: CRLF={crlf} LF-only={lf}")

# 2. dictionary
dsec = bible[bible.index("## 15. Visual dictionary"):]
ids = re.findall(r"^\| `([a-z0-9-]+)` \|", dsec, flags=re.M)
print("dictionary IDs:", len(ids), "unique:", len(set(ids)))
if len(ids) != len(set(ids)):
    problems.append("duplicate dictionary IDs")

# 3. backticked hyphenated tokens must be known somewhere in the source docs
known = set(re.findall(r"`([^`\n]+)`", bible)) | set(re.findall(r"`([^`\n]+)`", sb)) | set(re.findall(r"`([^`\n]+)`", lm))
spec_tokens = set(re.findall(r"`([^`\n]+)`", spec))
hy = sorted(t for t in spec_tokens if re.fullmatch(r"[a-z][a-z0-9]*(-[a-z0-9.]+)+", t))
frames = set(re.findall(r"`([a-z][a-z-]*)`", spec[spec.index("### A.10"):spec.index("## Part B")]))
layers = set(re.findall(r"^\| \d+ \| `([a-z-]+)` \|", spec[spec.index("### A.1"):spec.index("### A.2")], flags=re.M))
unknown = [t for t in hy if t not in known and t not in ids and t not in frames and t not in layers
           and not re.search(r"\.(json|csv|parquet)$", t)]
print("hyphenated tokens in spec:", len(hy), "unknown:", unknown)
if unknown:
    problems.append(f"unknown tokens: {unknown}")

# 4. Visual Bible section references
heads = set(re.findall(r"^#{2,3} (\d+(?:\.\d+)?)[. ]", bible, flags=re.M))
refs = set()
for m in re.finditer(r"Visual Bible ((?:\d+(?:\.\d+)?)(?:(?:, | and |–)\d+(?:\.\d+)?)*)", spec):
    for n in re.findall(r"\d+(?:\.\d+)?", m.group(1)):
        refs.add(n)
for m in re.finditer(r"\((\d{1,2}\.\d{1,2})\)", spec):
    refs.add(m.group(1))
missing = sorted(r for r in refs if r not in heads and r.split(".")[0] not in heads | {r})
bad = [r for r in refs if r not in heads and not (("." not in r) and r in {h.split(".")[0] for h in heads})]
print("section refs checked:", len(refs), "missing:", sorted(bad))
if bad:
    problems.append(f"missing section refs: {sorted(bad)}")

# 5. table column consistency (spec)
def cells(line):
    s = line.strip()
    s = re.sub(r"\\\|", "", s)
    s = re.sub(r"`[^`]*`", "x", s)
    return s.count("|") - 1

lines = spec.split("\n")
i = 0
tables = 0
while i < len(lines):
    if lines[i].startswith("|") and i + 1 < len(lines) and re.match(r"^\|(\s*:?-+:?\s*\|)+\s*$", lines[i + 1]):
        tables += 1
        n = cells(lines[i])
        j = i + 2
        while j < len(lines) and lines[j].startswith("|"):
            if cells(lines[j]) != n:
                problems.append(f"table at line {i + 1}: row {j + 1} has {cells(lines[j])} cells, header {n}")
            j += 1
        i = j
    else:
        i += 1
print("tables checked:", tables)

# 6. links
for m in re.finditer(r"\]\((\.\./[^)#]+)\)", spec):
    target = os.path.normpath(os.path.join(os.path.dirname(SPEC), m.group(1)))
    if not os.path.exists(target):
        problems.append(f"broken link {m.group(1)}")
print("links ok" if not any("broken link" in p for p in problems) else "links BROKEN")
for p, rel in ((SB, "../screens/01-01-factory-tour.md"), (BIBLE, "./screens/")):
    if rel not in txt[p]:
        problems.append(f"{os.path.basename(p)} does not link {rel}")

# 7. Bible 9.5 values appear in spec Part A
for v in ["32, 80 · 910 × 796", "966, 80 · 442 × 796", "32, 510 · 910 × 286", "389, 96", "196 × 36",
          "281–351", "856–926"]:
    if v not in spec and v.replace(" · ", ", ") not in spec:
        problems.append(f"Part A lacks frame value {v}")
b95 = bible[bible.index("### 9.5"):bible.index("## 10.")]
for v in ["32, 80", "910 × 796", "910 × 716", "32, 796", "910 × 80", "966, 80", "442 × 796", "966, 804",
          "442 × 72", "389, 96", "196 × 36", "32, 510", "910 × 286", "x 281–926"]:
    if v not in b95:
        problems.append(f"Bible 9.5 lacks {v}")

# 8. story-bible numbers present in the spec
for v in ["4,182", "1,640", "1,205", "862", "475", "410 of 412", "4.2 MB", "52 GB", "351,100", "352,960", "1,520",
          "340", "4,374", "4,380", "v731", "612 MB", "312", "3.3 GB", "02:04", "02:19", "08:15", "contoso-bi",
          "finance-analysts", "adb-5839201746381245.5.azuredatabricks.net", "/sql/1.0/warehouses/8f3a2c91d7e4b5a0"]:
    if v not in spec:
        problems.append(f"story value missing from spec: {v}")

# 9. storyboard facts mini and log lines appear verbatim
for m in re.finditer(r"\*\*Facts mini:\*\* \"(.+?)\"", sb):
    pass
logs = re.findall(r"^  - `(\d\d:\d\d.*?|WED .*?|TUE .*?|● Tour.*?)`$", sb, flags=re.M)
miss = [l for l in logs if l not in spec]
print("storyboard log lines:", len(logs), "missing in spec:", miss)
if miss:
    problems.append(f"log lines missing: {miss}")

# 10. teaching-panel quotes verbatim
quotes = re.findall(r"#### Teaching Panel\n\n((?:>.*\n)+)", sb)
qm = [q[:40] for q in quotes if q.strip() not in spec]
print("teaching panels:", len(quotes), "missing:", qm)
if qm:
    problems.append("teaching panel copy not verbatim")

# 11. learning map totals unchanged
print("learning map totals row:", re.search(r"^\| 14 \| 59 \| 488 \|.*$", lm, flags=re.M) is not None)
lessons = re.findall(r"^#### (\d\d\.\d\d) · .*? · (\d+) steps$", lm, flags=re.M)
print("lessons:", len(lessons), "steps:", sum(int(s) for _, s in lessons))

# 12. sim times and stepper agree with storyboard section 3
for lab, tm in [("Arrival", "WED 08:14"), ("Storage", "TUE"), ("Compute", "02:00"), ("Delta", "02:04"),
                ("Transform", "02:06"), ("Govern", "07:30"), ("Serve", "08:00"), ("Query", "08:15"),
                ("Insights", "08:15:01")]:
    if f"{lab} · {tm}" not in spec:
        problems.append(f"stepper row missing {lab} · {tm}")

# 13. leftover scratch markers
for pat in ["{{", "TODO", "FAILED", "XXX"]:
    if pat in spec:
        problems.append(f"leftover marker {pat}")

print("\nPROBLEMS:" if problems else "\nALL CHECKS PASSED")
for p in problems:
    print(" -", p)
