"""Frame map for Part A (scratch). 1 char = 12 px, 1 row = 25 px."""
W, H = 120, 36
SX, SY = 12, 25
grid = [[" "] * W for _ in range(H)]


def rect(x0, y0, x1, y1, label="", fill_label_row=0):
    c0, c1 = round(x0 / SX), min(round(x1 / SX), W - 1)
    r0, r1 = round(y0 / SY), min(round(y1 / SY), H - 1)
    for c in range(c0, c1 + 1):
        grid[r0][c] = "─"
        grid[r1][c] = "─"
    for r in range(r0, r1 + 1):
        grid[r][c0] = "│"
        grid[r][c1] = "│"
    grid[r0][c0], grid[r0][c1], grid[r1][c0], grid[r1][c1] = "┌", "┐", "└", "┘"
    if label:
        put(c0 + 1, r0 + 1 + fill_label_row, label[: c1 - c0 - 1])


def put(c, r, s):
    for k, ch in enumerate(s):
        if 0 <= c + k < W and 0 <= r < H:
            grid[r][c + k] = ch


rect(0, 0, 1439, 56)
put(1, 1, "☰  ▲ Databricks by Design 01 Visitor Center › Factory Tour: The Life of a Query › Step 1/9    [⌕ Search  ⌘K] ☾ (1/9)")
rect(32, 80, 942, 876)
rect(966, 80, 1408, 876)
put(5, 4, "[ZONE SIGN 48,96 · 56 h]")
put(5, 6, "[WED 08:14] sim clock 48,160")
put(31, 4, "[ Factory │ Technical ]")
put(60, 4, "[FACTS MINI →926]")
put(5, 30, "[≡ Legend · N] 48,744")
rect(670, 575, 926, 775, "CONTROL PANEL", 1)
put(4 + 32 // SX, 13, "SCENE VIEWPORT 32,80 · 910 × 716 · bg/scene · center 487,438")
put(4 + 32 // SX, 14, "safe area: 24 px inset · overlays: 16 px from the viewport edge")
rect(32, 796, 942, 876)
put(4, 33, "◀ ▶ ▷ 1× ⟲ │ ① ⟲ ② ③ ④ ⑤ ⑥ ⑦ ⑧ ⑨   TRANSPORT 48–256 · STEPPER 281–926")
put(round(990 / SX), 4, "01 · FACTORY ORIENTATION")
put(round(990 / SX), 5, "Lesson title (h2)")
put(round(990 / SX), 6, "Step N of 9")
put(round(990 / SX), 8, "[Kind] Step title (h3)")
put(round(990 / SX), 9, "Real-name chips (Technical)")
put(round(990 / SX), 11, "Body · body-l 18/28 · 394 w")
put(round(990 / SX), 14, "Action card")
put(round(990 / SX), 17, "Note callout")
put(round(990 / SX), 20, "SIMULATED · CONTOSO")
put(round(990 / SX), 21, "Facts tiles 2 × 2")
put(round(990 / SX), 25, "Factory log")
put(round(990 / SX), 28, "PANEL 966,80 · 442 × 796")
rect(966, 804, 1408, 876)
put(round(990 / SX), 33, "◀ Prev 990,822      Next ▶ →1384")
print("\n".join("".join(r).rstrip() for r in grid))
