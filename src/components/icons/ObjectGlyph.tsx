import { iconStroke } from "@/lib/step-kinds";

/**
 * Object glyphs — Visual Bible 6.1–6.3: a flat front silhouette of each dictionary object, on a
 * 24 × 24 grid with a 20 × 20 live area, stroked in `currentColor`. Reserved shapes stay with
 * their one owner: the bolt (`photon-bot`), the hexagon (governance objects), the filled lava dot
 * (`query-token`), Σ (`checkpoint-sheet`), and the wax seal (`ledger-page`). An object without a
 * glyph yet shows its neutral footprint (one isometric floor tile), which carries no meaning.
 */
const GLYPHS: Record<string, React.ReactNode> = {
  /* Campus and platform */
  "sealed-warehouse": (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M3 11h18M10 20v-5h4v5" />
      <path d="M10.5 15h3" />
    </>
  ),
  "track-building": (
    <>
      <rect x="3" y="9" width="18" height="11" rx="2" />
      <path d="M7 14h2M11 14h2M15 14h2M12 9V6" />
      <circle cx="12" cy="4.5" r="1.25" />
    </>
  ),
  "track-signpost": <path d="M12 3v18M8 21h8M12 5.5h6.5l2 2-2 2H12M12 12H5.5l-2 2 2 2H12" />,
  "workspace-office": (
    <>
      <rect x="4" y="6" width="16" height="14" rx="2" />
      <path d="M8 9.5h8M10.5 20v-5.5h3V20" />
    </>
  ),
  "head-office": (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 9.5h16M4 15h16M12 4v16" />
    </>
  ),
  "turnkey-hall": (
    <>
      <path d="M3 9.5 12 4l9 5.5" />
      <rect x="5" y="9.5" width="14" height="10.5" rx="1.5" />
      <path d="M9.5 20v-5.5h5V20" />
    </>
  ),
  "source-depot": (
    <>
      <rect x="3" y="9" width="12" height="11" rx="1.5" />
      <path d="M6 20v-5h6v5M15 14h5.5v6H15M9 9V6" />
    </>
  ),
  "storage-yard": (
    <>
      <path d="M3 20v-8M21 20v-8M3 14h18M3 18h18" />
      <rect x="8" y="3.5" width="8" height="5" rx="1" />
      <path d="M10 8.5V12M14 8.5V12" />
    </>
  ),
  "landing-lot": (
    <>
      <rect x="3" y="8" width="18" height="12" rx="2" strokeDasharray="2.5 2.5" />
      <rect x="7" y="12.5" width="4" height="4" rx="0.75" />
      <rect x="13" y="12.5" width="4" height="4" rx="0.75" />
    </>
  ),
  "relay-line": (
    <>
      <path d="M3 18 21 6" strokeDasharray="2.5 2.5" />
      <circle cx="9" cy="14" r="1.25" />
      <circle cx="15" cy="10" r="1.25" />
    </>
  ),
  "campus-fence": <path d="M3 9h18M3 15h18M5 6v14M12 6v14M19 6v14" />,
  "ip-slots": (
    <>
      <rect x="4" y="4" width="16" height="10" rx="1.5" />
      <path d="M8 4v10M12 4v10M16 4v10M4 9h16M12 14v7" />
    </>
  ),
  "standby-pad": (
    <>
      <path d="M3 19.5h18" />
      <rect x="4.5" y="11" width="4" height="6" rx="2" />
      <rect x="10" y="11" width="4" height="6" rx="2" />
      <rect x="15.5" y="11" width="4" height="6" rx="2" />
    </>
  ),
  "power-meter": (
    <>
      <rect x="5" y="4" width="14" height="16" rx="2" />
      <path d="M8.5 12.5a3.5 3.5 0 0 1 7 0M12 12.5l1.75-2M9 16.5h6" />
    </>
  ),

  /* Data, files, and Delta */
  "table-bay": (
    <>
      <path d="M3 20.5h18" />
      <rect x="5.5" y="13" width="5.5" height="5" rx="1" />
      <rect x="13" y="13" width="5.5" height="5" rx="1" />
      <rect x="9.25" y="6.5" width="5.5" height="5" rx="1" />
    </>
  ),
  crate: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10.5h16M9.5 10.5V20M14.5 10.5V20M9 7.75h6" />
    </>
  ),
  envelope: (
    <>
      <rect x="3" y="6.5" width="18" height="12" rx="2" />
      <path d="M3.5 7.5 12 13l8.5-5.5" />
    </>
  ),
  "packing-slip": (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="1.5" />
      <path d="M8 8h3M13 8h3M8 12h3M13 12h3M8 16h3M13 16h3" />
    </>
  ),
  "row-group-tray": (
    <>
      <path d="M4 6.5h16l-1.5 12h-13z" />
      <path d="M7.75 10.5h8.5M7.25 14.5h9.5" />
    </>
  ),
  "column-compartment": (
    <>
      <rect x="4" y="4.5" width="16" height="15" rx="1.5" />
      <path d="M9.25 4.5v15M14.75 4.5v15M12 8.5v7" />
    </>
  ),
  record: (
    <>
      <rect x="2.5" y="9" width="19" height="6" rx="1" />
      <path d="M7.5 9v6M12 9v6M16.5 9v6" />
    </>
  ),
  "yard-lane": <path d="M6 21 9 3M18 21 15 3M12 4.5v2M12 10v2M12 15.5v2" />,
  "delivery-cart": (
    <>
      <path d="M3 16h15.5l1.5-2.5M18.5 16V8.5h2" />
      <rect x="5" y="9.5" width="5" height="6.5" rx="0.75" />
      <rect x="11.5" y="11.5" width="4" height="4.5" rx="0.75" />
      <circle cx="7" cy="18.75" r="1.5" />
      <circle cx="15" cy="18.75" r="1.5" />
    </>
  ),
  ledger: (
    <>
      <rect x="6" y="3.5" width="12" height="10.5" rx="1.5" />
      <path d="M9 3.5v2.5M12 3.5v2.5M15 3.5v2.5M9 9.5h6M12 14v6M8 20.5h8" />
    </>
  ),
  "ledger-page": (
    <>
      <path d="M6 3h9l3 3v15H6z" />
      <path d="M9 8h5M9 11h6" />
      <circle cx="13.5" cy="16" r="2.5" />
      <path d="M12.5 18.4 12 20.5M14.5 18.4l.5 2.1" />
    </>
  ),
  "checkpoint-sheet": (
    <>
      <rect x="4.5" y="5" width="12.5" height="16" rx="1.5" />
      <path d="M7 3h10.5a2 2 0 0 1 2 2v13M14 9.5H9.5l2.75 3.25-2.75 3.25H14" />
    </>
  ),
  "bookmark-ribbon": <path d="M8 3h8v18l-4-3.5L8 21z" />,
  "quarantine-cage": (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 5v15M12 5v15M16 5v15M4 9.5h16" />
    </>
  ),

  /* Compute */
  "cluster-hall": (
    <>
      <rect x="2.5" y="4.5" width="19" height="15.5" rx="2" strokeDasharray="2.5 2.5" />
      <rect x="5.5" y="10" width="4.5" height="7" rx="1" />
      <rect x="12" y="13" width="3.5" height="4" rx="0.75" />
      <rect x="17" y="13" width="2" height="4" rx="0.75" />
    </>
  ),
  "control-booth": (
    <>
      <rect x="6" y="4" width="12" height="11.5" rx="2" />
      <path d="M6 9.5h12M4 20.5h16M7.5 15.5v5M16.5 15.5v5" />
    </>
  ),
  "manager-bot": (
    <>
      <rect x="4.5" y="3.5" width="9.5" height="17" rx="4.75" />
      <path d="M4.5 8.5h9.5" />
      <circle cx="9.25" cy="12" r="1.25" />
      <rect x="15" y="10" width="5.5" height="7.5" rx="1" />
    </>
  ),
  workstation: (
    <>
      <rect x="4" y="10.5" width="14" height="6" rx="1" />
      <path d="M3 20h18M9 13.5h4M18 10.5V8" />
      <circle cx="18" cy="6.5" r="1.25" />
    </>
  ),
  "worker-bot": (
    <>
      <rect x="8" y="4" width="8" height="16" rx="4" />
      <circle cx="12" cy="9" r="1.25" />
    </>
  ),
  "photon-bot": (
    <>
      <rect x="6" y="5" width="8" height="13" rx="4" />
      <path d="M7 9h6M3.5 20.5h13M3.5 20.5v-2M16.5 20.5v-2M19.5 3l-2.25 4.25h3L18 11.5" />
    </>
  ),
  "clock-tower": (
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="M12 6v3l2 1.5M12 15v5.5M9 20.5h6" />
    </>
  ),
  "dispatch-tower": (
    <>
      <rect x="7.5" y="3" width="9" height="17.5" rx="2" />
      <path d="M10 7h4M10 10h4M10 13h4M4.5 20.5h15" />
    </>
  ),
  "dispatch-ticket": (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M4 9h16M8 13h8M8 16h5" />
    </>
  ),
  "run-strip": (
    <>
      <rect x="2.5" y="9" width="19" height="6" rx="1.5" />
      <path d="M8.75 9v6M15.25 9v6M4.75 12.25l1 1 1.75-2" />
    </>
  ),
  "conveyor-belt": (
    <>
      <rect x="2.5" y="8.5" width="19" height="7" rx="3.5" />
      <path d="M8 10.5 9.5 12 8 13.5M12 10.5l1.5 1.5-1.5 1.5M16 10.5l1.5 1.5-1.5 1.5" />
    </>
  ),
  "merge-point": <path d="M5 4h14l-5 7v4.5h-4V11zM3 20h18" />,
  "qc-gate": (
    <>
      <path d="M5 20V9a7 7 0 0 1 14 0v11M3 20h18M19 12l2.5-2.5" />
      <circle cx="12" cy="7" r="1.25" />
    </>
  ),
  "check-ring": (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.5 2.5 2.5L16 9.5" />
    </>
  ),

  /* Governance */
  "security-office": (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="m12 10 3 1.75v3.5L12 17l-3-1.75v-3.5z" />
    </>
  ),
  "campus-directory": (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 8h18M6.5 11h4M8.25 11v5.5h3M8.25 14h3M13.5 14h4M13.5 16.5h4" />
    </>
  ),
  "badge-desk": <path d="M3 14h18M5 14v6.5M19 14v6.5M12 3.5l3 1.75v3.5L12 10.5l-3-1.75v-3.5z" />,
  "turnstile-gate": (
    <>
      <path d="M6 20.5V9l3-4h6l3 4v11.5M9 14.5h6M12 11.5v6" />
      <circle cx="12" cy="7.5" r="0.75" />
    </>
  ),
  "grant-badge": <path d="m12 4 7 4v8l-7 4-7-4V8zM12 4V2M9.5 12h5" />,
  "id-card": (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M3 10h18M7 14h5M7 16.25h3" />
    </>
  ),
  "group-stack": (
    <>
      <rect x="3" y="8" width="14" height="11" rx="2" />
      <path d="M6.5 8V5.5h14.5v10.5H17M3 11.5h14" />
    </>
  ),
  "escort-pass": (
    <>
      <path d="m8 3 4 5 4-5" />
      <rect x="6" y="8" width="12" height="13" rx="2" />
      <circle cx="12" cy="14.5" r="3" />
    </>
  ),
  cctv: (
    <>
      <rect x="3.5" y="6.5" width="12.5" height="6.5" rx="1.5" />
      <path d="m16 8.25 4.5-2v6.5l-4.5-2M8.5 13v4.5h-4" />
      <circle cx="6.5" cy="9.75" r="0.75" />
    </>
  ),
  "records-board": (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M7 8h10M7 11.5h10M7 15h10" />
    </>
  ),
  "lineage-thread": (
    <>
      <circle cx="5" cy="17.5" r="2" />
      <circle cx="19" cy="6.5" r="2" />
      <path d="M7 17c5-1 5-9 10-10" strokeDasharray="0.5 2.5" />
    </>
  ),
  "catalog-building": (
    <>
      <path d="m12 3 2.6 1.5v3L12 9 9.4 7.5v-3z" />
      <rect x="4" y="9.5" width="16" height="11" rx="2" />
      <path d="M4 13.25h16M4 17h16" />
    </>
  ),
  "foreign-building": (
    <>
      <path d="m12 3 2.6 1.5v3L12 9 9.4 7.5v-3z" />
      <rect x="4" y="9.5" width="16" height="11" rx="2" strokeDasharray="2.5 2.5" />
      <path d="M4 13.25h16M4 17h16" strokeDasharray="2.5 2.5" />
    </>
  ),
  "schema-floor": (
    <>
      <path d="m3 14 9-4.5 9 4.5-9 4.5z" />
      <path d="M3 14v3l9 4.5 9-4.5v-3M12 18.5v3" />
      <rect x="9.25" y="3.5" width="5.5" height="4.5" rx="1" />
    </>
  ),
  "volume-locker": (
    <>
      <rect x="4.5" y="3.5" width="15" height="17" rx="2" />
      <path d="M9.5 3.5v17M14.5 3.5v17" />
      <circle cx="8" cy="12" r="0.5" />
      <circle cx="13" cy="12" r="0.5" />
      <circle cx="16" cy="12" r="0.5" />
    </>
  ),
  "function-cabinet": (
    <>
      <rect x="6" y="3.5" width="12" height="17" rx="2" />
      <path d="M6 12h12M10.5 16.25h3" />
      <path d="m12 5.25 1.6.9v1.8l-1.6.9-1.6-.9v-1.8z" />
    </>
  ),
  "model-case": (
    <>
      <rect x="4.5" y="5" width="15" height="13" rx="2.5" />
      <path d="M3 20.5h18" />
      <path d="m12 8 2.6 1.5v3L12 14l-2.6-1.5v-3z" />
    </>
  ),
  "service-badge": (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3 9h18" />
      <circle cx="12" cy="13.75" r="1.75" />
      <path d="M12 10.9v.9M12 15.7v.9M9.15 13.75h.9M13.95 13.75h.9M10 11.8l.65.65M13.35 15.05l.65.65M14 11.8l-.65.65M10.65 15.05l-.65.65" />
    </>
  ),
  "owner-deed": (
    <>
      <path d="M6 3h9l3 3v15H6z" />
      <path d="M9 8h5M9 11h6" />
      <path d="m14.5 14.25 2.1 1.2v2.4l-2.1 1.2-2.1-1.2v-2.4z" />
    </>
  ),
  "key-tag": (
    <>
      <path d="m12 3 6 3.5v7L12 17l-6-3.5v-7z" />
      <circle cx="10.25" cy="10" r="1.5" />
      <path d="M11.75 10H15M13.75 10v1.75M12 17v4" />
    </>
  ),
  "key-box": (
    <>
      <rect x="4" y="3.5" width="16" height="17" rx="2" />
      <path d="M4 8h16" />
      <circle cx="8.5" cy="12" r="1.25" />
      <circle cx="12" cy="12" r="1.25" />
      <circle cx="15.5" cy="12" r="1.25" />
      <path d="M8.5 13.25V17M12 13.25V17M15.5 13.25V17" />
    </>
  ),
  "padlock-sign": (
    <>
      <rect x="4.5" y="3" width="15" height="12" rx="2" />
      <path d="M12 15v6M9 21h6" />
      <rect x="9.5" y="8.5" width="5" height="4" rx="0.75" />
      <path d="M10.5 8.5V7.75a1.5 1.5 0 0 1 3 0v.75" />
    </>
  ),
  "filter-screen": (
    <>
      <path d="M3.5 4.5h17M3.5 19.5h17" />
      <path d="M7 4.5v15M11 4.5v15M15 4.5v15M19 4.5v15" strokeDasharray="3 2" />
    </>
  ),
  "redaction-bar": (
    <>
      <rect x="3" y="7.5" width="18" height="9" rx="1" />
      <path d="M9 7.5v9M15 7.5v9" />
      <rect x="9" y="10" width="6" height="4" fill="currentColor" />
    </>
  ),
  "tag-label": (
    <>
      <rect x="6" y="6.5" width="12" height="14.5" rx="2.5" />
      <circle cx="12" cy="10" r="1.25" />
      <path d="M12 8.75 14.5 3.5M9.5 15h5M9.5 17.75h3" />
    </>
  ),

  /* Serving and the query */
  "service-counter": (
    <>
      <rect x="3" y="5" width="18" height="15" rx="2" />
      <path d="M3 14.5h18M7 8.5v3M12 8.5v3M17 8.5v3" />
    </>
  ),
  "counter-window": (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 15h16" />
      <rect x="10.25" y="7" width="3.5" height="8" rx="1.75" />
    </>
  ),
  shutter: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 8h16M4 11h16M4 14h16M4 17h16" />
    </>
  ),
  "size-plate": (
    <>
      <rect x="3" y="8" width="18" height="8" rx="2" />
      <path d="M7 12h10M7 8V5M17 8V5" />
    </>
  ),
  "answer-rack": (
    <>
      <path d="M5 3v18M19 3v18M5 21h14" />
      <rect x="7.5" y="4.5" width="9" height="4" rx="0.75" />
      <rect x="7.5" y="10.5" width="9" height="4" rx="0.75" />
      <rect x="7.5" y="16.5" width="9" height="2.5" rx="0.75" />
    </>
  ),
  stockroom: (
    <>
      <path d="M4 3v18M20 3v18M4 9h16M4 15h16M4 21h16" />
      <rect x="6.5" y="5.5" width="4.5" height="3.5" rx="0.5" />
      <rect x="13" y="11.5" width="4.5" height="3.5" rx="0.5" />
    </>
  ),
  "report-screen": (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M7 13v-2M10.5 13V8.5M14 13v-3M17.5 13V7.5M12 16v4.5M8 20.5h8" />
    </>
  ),
  "queue-lane": (
    <>
      <path d="M4 20.5V11M12 20.5V11M20 20.5V11M4 12q4 2.5 8 0t8 0" />
      <circle cx="8" cy="17.5" r="1.5" />
      <circle cx="16" cy="17.5" r="1.5" />
    </>
  ),
  "query-token": (
    <>
      <path d="M3 12h3.5M8.5 12h1.5" />
      <circle cx="15.5" cy="12" r="5" fill="var(--token-lava)" stroke="none" />
    </>
  ),
  "question-card": (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 17l-1 3.5 4-3.5M10 8.5a2 2 0 1 1 2.75 1.85c-.45.2-.75.6-.75 1.1v.55M12 14.5h.01" />
    </>
  ),
  "route-marker": (
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="M12 15v6M11 7.25l1.25-1v5.5" />
    </>
  ),
  "plan-card": (
    <>
      <rect x="3" y="3" width="12" height="7" rx="1.5" />
      <rect x="9" y="14" width="12" height="7" rx="1.5" />
      <path d="M9 10v4" />
    </>
  ),
  "reference-sheet": (
    <>
      <path d="M6 3h10l3 3v15H6z" />
      <path d="M8.75 5.75h2.5M9 10h7M9 13h7M9 16h5" />
    </>
  ),
  "vector-strip": (
    <>
      <rect x="9" y="2.5" width="6" height="19" rx="1.5" />
      <path d="M9 7h6M9 11.5h6M9 16h6" />
    </>
  ),
  "result-tray": <path d="M3 15h18l-2 4.5H5zM7 12v-2M10.5 12V6M14 12V8.5M17.5 12v-1" />,
  "reader-bot": (
    <>
      <rect x="4.5" y="6" width="7.5" height="14" rx="3.75" />
      <circle cx="8.25" cy="10.5" r="1.25" />
      <rect x="13.5" y="9" width="6.5" height="8.5" rx="1" />
      <path d="M15.5 9V7.75h2.5V9M15 12.5h3.5M15 14.75h2.5" />
    </>
  ),

  /* Streaming: the conveyor hall */
  "trigger-gate": (
    <>
      <rect x="3.5" y="8" width="4.5" height="12.5" rx="1" />
      <path d="M8 11.5h12.5v3H8M13 11.5v3M17 11.5v3" />
    </>
  ),
  "batch-tray": (
    <>
      <rect x="3" y="13.5" width="18" height="5.5" rx="1.5" />
      <rect x="7" y="5.5" width="10" height="8" rx="1" />
      <path d="M9.5 8.5h5M9.5 11h3" />
    </>
  ),
  "offset-tick": (
    <>
      <path d="M3 19h18M5.5 19v-3M9 19v-3M15 19v-3M18.5 19v-3M12 19V8.5" />
      <rect x="9.5" y="3.5" width="5" height="5" rx="1" />
    </>
  ),
  "stream-logbook": (
    <>
      <rect x="5" y="4.5" width="14" height="16" rx="2" />
      <path d="M9.5 3h5v3h-5zM12 9.5v8.5M7.75 11.5h2.5M7.75 14.5h2.5M7.75 17.5h2.5M13.75 11.5h2.5" />
    </>
  ),
  "tally-board": (
    <>
      <rect x="3.5" y="4" width="17" height="11" rx="1.5" />
      <path d="M7 7.5v4M9 7.5v4M11 7.5v4M13 7.5v4M6.25 10.5 13.75 8.25M17 7.5v4M7 15v5.5M17 15v5.5" />
    </>
  ),
  "window-band": (
    <>
      <path d="M3 19h18M6 4.5v3.5M18 4.5v3.5M6 6.25h12" />
      <rect x="6" y="11" width="12" height="5.5" rx="0.75" />
    </>
  ),
  "watermark-line": (
    <>
      <path d="M8 3.5v17" strokeDasharray="2.5 2.5" />
      <path d="M8 4.5h10.5l-2.5 3 2.5 3H8" />
    </>
  ),
  "late-chute": (
    <>
      <path d="M4.5 10 19.5 16M4.5 14.5 19.5 20.5M4.5 10v4.5M19.5 16v4.5" />
      <rect x="8" y="3.5" width="5.5" height="3.5" rx="0.5" strokeDasharray="2 1.5" />
    </>
  ),
  "holding-area": (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" strokeDasharray="2.5 2.5" />
      <path d="M9.5 8h5l-5 8h5z" />
    </>
  ),
  "message-rail": (
    <>
      <rect x="5" y="6.5" width="14" height="8" rx="1" />
      <path d="M12 6.5v8M19 10.5h2.5M2.5 17.5h19M2.5 20.5h19M6 17.5v3M12 17.5v3M18 17.5v3" />
    </>
  ),

  /* Ingestion: the receiving docks */
  "receiving-dock": (
    <>
      <rect x="3" y="6.5" width="18" height="13.5" rx="1.5" />
      <path d="M3 10.5h18M6.5 20v-6h4v6M13.5 20v-6h4v6" />
    </>
  ),
  "listing-clerk": (
    <>
      <rect x="6.5" y="3.5" width="11" height="4" rx="1" />
      <path d="M9 5.5h1M12 5.5h1M15 5.5h1" />
      <rect x="4.5" y="10" width="7" height="10.5" rx="3.5" />
      <circle cx="8" cy="13.5" r="1.1" />
      <rect x="13.5" y="12" width="6" height="8" rx="1" />
      <path d="M15 15h3M15 17.5h2" />
    </>
  ),
  doorbell: (
    <>
      <path d="M6 17h12l-1.5-2v-4.5a4.5 4.5 0 0 0-9 0V15z" />
      <path d="M10.5 19.5a1.5 1.5 0 0 0 3 0M12 4.5V6M3.5 10a8.5 8.5 0 0 1 1.5-3.5M20.5 10A8.5 8.5 0 0 0 19 6.5" />
    </>
  ),
  "ticket-queue": (
    <>
      <rect x="6" y="3.5" width="12" height="9" rx="1.5" />
      <path d="M9 8h6M10 12.5V20l2-1.5 2 1.5v-7.5" />
    </>
  ),
  "receipt-roll": (
    <>
      <rect x="4" y="3.5" width="16" height="6" rx="2" />
      <path d="M7 9.5V20.5l2-1.25 2 1.25 2-1.25 2 1.25 2-1.25V9.5M9.5 13h5M9.5 16h3.5" />
    </>
  ),
  "packing-template": (
    <>
      <rect x="4" y="3.5" width="16" height="12" rx="1.5" />
      <path d="M7.5 7.5h3M12.5 7.5h4M7.5 10.5h3M12.5 10.5h4M7.5 13h3M12.5 13h2M8 15.5l-2.5 5M16 15.5l2.5 5" />
    </>
  ),
  "schema-card": (
    <>
      <rect x="5.5" y="5" width="12" height="16" rx="1.5" />
      <path d="M8.5 5V3h12v15.5h-3M8.5 10h6M8.5 13.5h6M8.5 17h3.5" />
    </>
  ),
  "rescued-bin": (
    <>
      <path d="M3.5 8.5h17M4.75 8.5 6 20.5h12l1.25-12" />
      <path d="M10 12.5a2 2 0 1 1 2.75 1.85c-.45.2-.75.6-.75 1.1v.4M12 18h.01" />
    </>
  ),
  "checkoff-list": (
    <>
      <rect x="5" y="4.5" width="14" height="16" rx="2" />
      <path d="M9.5 3h5v3h-5zM8 10.25l1.25 1.25 2.25-2.5M13 10.5h3M8 15.75 9.25 17l2.25-2.5M13 16h3" />
    </>
  ),
  "supplier-truck": (
    <>
      <rect x="2.5" y="6.5" width="12" height="10" rx="1" />
      <path d="M14.5 10h3.25l3.25 3.5v3h-6.5M2.5 16.5h2M8 16.5h3" />
      <circle cx="6.5" cy="18.5" r="1.75" />
      <circle cx="17" cy="18.5" r="1.75" />
    </>
  ),

  /* Change data capture: the change-order desk */
  "change-slip": (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="1.5" />
      <path d="M5 8h14M8.5 5.75h3M12 11.5l3 5.25H9z" />
    </>
  ),
  "snapshot-binder": (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="1.5" />
      <path d="M8.5 3.5v17M5 7.5h3.5M5 12h3.5M5 16.5h3.5M11.5 8h5M11.5 11.5h5M11.5 15h5" />
    </>
  ),
  "diff-machine": (
    <>
      <rect x="2.5" y="3.5" width="6" height="7.5" rx="1" />
      <rect x="2.5" y="13" width="6" height="7.5" rx="1" />
      <rect x="12" y="6.5" width="9.5" height="11" rx="1.5" />
      <path d="M8.5 7h3.5M8.5 16.75h3.5M14.5 10.5h4.5M14.5 13.5h4.5" />
    </>
  ),
  "reconciliation-desk": (
    <>
      <path d="M3 12.5h18M5.5 12.5v8M18.5 12.5v8" />
      <rect x="4" y="8" width="5.5" height="4.5" rx="0.75" />
      <rect x="14.5" y="8" width="5.5" height="4.5" rx="0.75" />
      <path d="M11 5h2v7.5h-2zM6.5 5.5h1.5M16 5.5h2" />
    </>
  ),
  "history-drawer": (
    <>
      <rect x="4" y="11" width="16" height="9.5" rx="1.5" />
      <path d="M10 15.75h4M6.5 11V6.5h4.5V11M12.5 11V4h4.5v7" />
    </>
  ),
  "history-card": (
    <>
      <rect x="5" y="4" width="14" height="16" rx="1.5" />
      <path d="M8.5 8h7M8.5 11h4M8 14.5v3M16 14.5v3M8 16h8" />
    </>
  ),
  "bulletin-board": (
    <>
      <rect x="3.5" y="3.5" width="17" height="13" rx="1.5" />
      <rect x="6" y="6.25" width="7" height="2" rx="0.5" />
      <rect x="6" y="9.5" width="10" height="2" rx="0.5" />
      <rect x="6" y="12.75" width="5.5" height="2" rx="0.5" />
      <path d="M8 16.5V21M16 16.5V21M6 21h12" />
    </>
  ),
  "change-strip": (
    <>
      <rect x="2.5" y="8.5" width="19" height="7" rx="1" />
      <path d="M5 13.75l1.75-3.5 1.75 3.5zM11 12h7.5" />
    </>
  ),
  "auto-change-desk": (
    <>
      <rect x="3" y="13.5" width="18" height="7" rx="1.5" />
      <path d="M7 13.5V7.5h8l3 3.25v2.75M8 17h8" />
      <circle cx="7" cy="7.5" r="1.5" />
    </>
  ),

  /* Declarative pipelines: the self-building line */
  "spec-sheet": (
    <>
      <rect x="6" y="3" width="12" height="11" rx="1" />
      <path d="M9 6.5h6M9 9h6M9 11.5h3M12 14l-4 6.5M12 14l4 6.5M7 20.5h10" />
    </>
  ),
  "intake-hopper": (
    <>
      <path d="M4 4.5h16l-4 7H8z" />
      <rect x="6" y="11.5" width="12" height="8.5" rx="1.5" />
      <path d="M9.5 16h5" />
    </>
  ),
  "display-case": (
    <>
      <rect x="3" y="4.5" width="18" height="15.5" rx="2" />
      <rect x="6.5" y="12" width="4.5" height="5.5" rx="0.75" />
      <rect x="13" y="12" width="4.5" height="5.5" rx="0.75" />
      <path d="M6.5 8l2-.5M15 7.5h2" />
    </>
  ),
  "view-frame": (
    <>
      <rect x="4" y="4.5" width="16" height="15" rx="2" strokeDasharray="2.5 2.5" />
      <path d="M9 8v8M15 8v8" />
    </>
  ),
  "event-roll": (
    <>
      <circle cx="7.5" cy="8" r="4.5" />
      <circle cx="7.5" cy="8" r="1" />
      <path d="M12 8h8.5v12.5h-8.5V12M14.5 12.5h3.5M14.5 15.5h3.5M14.5 18.5h2" />
    </>
  ),
  "update-strip": (
    <>
      <rect x="2.5" y="9.5" width="4" height="5" rx="1.5" />
      <rect x="7.75" y="9.5" width="4" height="5" rx="1.5" />
      <rect x="13" y="9.5" width="4" height="5" rx="1.5" />
      <rect x="18.25" y="9.5" width="3.25" height="5" rx="1.5" strokeDasharray="1.75 1.75" />
    </>
  ),

  /* Orchestration (Track 10) */
  "dispatch-board": (
    <>
      <rect x="3" y="3.5" width="18" height="13" rx="2" />
      <rect x="5.5" y="8" width="4" height="3" rx="0.75" />
      <rect x="14.5" y="6" width="4" height="3" rx="0.75" />
      <rect x="14.5" y="11" width="4" height="3" rx="0.75" />
      <path d="M9.5 9.5H12V7.5h2.5M12 9.5v3h2.5M8 16.5v4M16 16.5v4" />
    </>
  ),
  "dependency-arrow": (
    <>
      <path d="M3 14h16M14.5 9.5 19 14l-4.5 4.5" />
      <rect x="7.5" y="4" width="7" height="3.5" rx="1" />
    </>
  ),
  "branch-switch": (
    <>
      <path d="M3 12h5.5M8.5 12 14 6.5h7M8.5 12l5.5 5.5h7" />
      <circle cx="8.5" cy="12" r="1.5" />
    </>
  ),
  "fan-out-rack": (
    <>
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M12 7v3.5M12 10.5H5.5v2M12 10.5h6.5v2M12 10.5v2" />
      <rect x="3" y="12.5" width="5" height="4" rx="1" />
      <rect x="9.5" y="12.5" width="5" height="4" rx="1" />
      <rect x="16" y="12.5" width="5" height="4" rx="1" />
      <path d="M3 20.5h18" />
    </>
  ),
  "value-tag": (
    <>
      <path d="M3.5 12 8.5 6.5h12v11h-12z" />
      <circle cx="8.25" cy="12" r="1" />
      <path d="M12.5 10h5M12.5 14h3.5" />
    </>
  ),
  "ledger-watcher": (
    <>
      <path d="M3 9.5c2.5-4 5.5-5.5 9-5.5s6.5 1.5 9 5.5c-2.5 4-5.5 5.5-9 5.5S5.5 13.5 3 9.5Z" />
      <circle cx="12" cy="9.5" r="2.5" />
      <path d="M6 20.5h12M8.5 17.5l-1 3M15.5 17.5l1 3" />
    </>
  ),
  "loop-sign": (
    <>
      <rect x="3.5" y="3" width="17" height="15" rx="2" />
      <path d="M7.6 10.4A4.5 4.5 0 0 1 15.4 8.2M15.8 5.6v3h-3M16.4 12.6A4.5 4.5 0 0 1 8.6 14.8M8.2 17.4v-3h3" />
      <path d="M8 18v3M16 18v3" />
    </>
  ),
  "retry-counter": (
    <>
      <rect x="3" y="7" width="18" height="10" rx="2" />
      <path d="M9.2 12a2.7 2.7 0 1 1-.7-1.8M8.9 8.7v1.9H7" />
      <path d="M14 12h4" />
    </>
  ),
  "repair-wrench": (
    <>
      <path d="M4.5 19.5 12 12" />
      <path d="M12.5 11.5 11 7.8a4 4 0 0 1 5.6-4L14 6.4l.4 2 2 .4 2.6-2.6a4 4 0 0 1-4 5.6Z" />
    </>
  ),
  "alarm-bell": (
    <>
      <path d="M6 16.5v-5a6 6 0 0 1 12 0v5l1.5 2h-15Z" />
      <path d="M10 20.5a2 2 0 0 0 4 0M12 3v2.2" />
    </>
  ),
  "run-timeline": (
    <>
      <path d="M3.5 4v16h17" />
      <rect x="6" y="6.5" width="6" height="2.5" rx="0.75" />
      <rect x="9" y="10.7" width="8" height="2.5" rx="0.75" />
      <rect x="13" y="14.9" width="6" height="2.5" rx="0.75" />
    </>
  ),
  "andon-beacon": (
    <>
      <path d="M8 16v-4a4 4 0 0 1 8 0v4" />
      <rect x="6.5" y="16" width="11" height="3.5" rx="1" />
      <path d="M12 3.5v2M5.5 6.5l1.5 1.5M18.5 6.5 17 8" />
    </>
  ),
  "policy-plate": <path d="m12 3.5 7.3 4.25v8.5L12 20.5l-7.3-4.25v-8.5zM8.75 10.5h6.5M8.75 13.5h4" />,

  /* Performance (Track 11) */
  "compaction-press": (
    <>
      <path d="M12 3v5.5M7 8.5h10" />
      <rect x="4" y="11.5" width="16" height="8.5" rx="1.5" />
      <path d="M4 15.5h16M12 11.5v8.5" />
    </>
  ),
  "maintenance-bot": (
    <>
      <rect x="6.5" y="6.5" width="9" height="9.5" rx="4" />
      <circle cx="10" cy="10.5" r="1" />
      <circle cx="13" cy="10.5" r="1" />
      <path d="M9 20v-4M13 20v-4M11 6.5v-3M18 11h3M19.5 9.5v3" />
    </>
  ),
  "shelving-rack": (
    <>
      <path d="M3.5 20.5h17M5 3.5v17M19 3.5v17M5 9.5h14M5 15.5h14" />
      <path d="M7.5 9.5v-3M10 9.5v-4.5M12.5 9.5v-3M15 9.5v-4M7.5 15.5v-3M10 15.5v-2M12.5 15.5v-3.5" />
    </>
  ),
  "z-path": (
    <>
      <path d="M5 5.5h14L5 18.5h14" />
      <path d="M16.5 16 19 18.5 16.5 21" />
    </>
  ),
  "partition-room": (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
      <path d="M3.5 9.5h17M10 19.5v-5.5h4v5.5M7 7h2M15 7h2" />
    </>
  ),
  "salt-splitter": (
    <>
      <path d="M7.5 9.5h9l1 10a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1Z" />
      <path d="M9 9.5c0-3 1-5.5 3-5.5s3 2.5 3 5.5" />
      <path d="M10.5 6.5h.01M13.5 6.5h.01M12 5h.01M10.5 14h3" />
    </>
  ),
  "spill-puddle": (
    <>
      <path d="M12 3.5c1.6 2 2.5 3.5 2.5 4.6a2.5 2.5 0 0 1-5 0c0-1.1.9-2.6 2.5-4.6Z" />
      <path d="M3.5 18c0-1.8 1.8-2.8 4-3.2 1-2.2 4-2.6 5.4-1.2 2.4-.8 5.4.5 5.4 2.8 1.6.4 2.2 1.4 1.7 2.4-.5 1.2-2.4 1.2-4 1.2H8c-2.4 0-4.5-.4-4.5-2Z" />
    </>
  ),
  workbench: (
    <>
      <rect x="3" y="8" width="18" height="3" rx="0.75" />
      <path d="M5 11v9.5M19 11v9.5M12 4v4M9 15.5h6" />
    </>
  ),
  "control-screen": (
    <>
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M6.5 12.5 9.5 9l2.5 2.5L15.5 7l2 2.5M9 20h6M12 16v4" />
    </>
  ),
  "bench-pin": (
    <>
      <rect x="4" y="13" width="12" height="3" rx="0.75" />
      <rect x="4" y="17.5" width="12" height="3" rx="0.75" />
      <path d="M16.5 3.5l4 4M18.6 5.6 14 10.2l-2.4.4.4-2.4 4.6-4.6M12.2 10.4 8 14.5" />
    </>
  ),

  /* Architecture (Track 13) and troubleshooting (Track 14) */
  "blueprint-tube": (
    <>
      <rect x="3" y="8" width="18" height="8" rx="2" />
      <path d="M7 8v8M17 8v8M10 12h4" />
    </>
  ),
  "shipping-rail": (
    <>
      <path d="M3 15h18M3 19h18M6 15v4M10 15v4M14 15v4M18 15v4" />
      <path d="M8 15V8h8v7M12 8V4.5" />
    </>
  ),
  "revision-stamp": (
    <>
      <path d="M10 3.5h4v6l3 3.5v3H7v-3l3-3.5Z" />
      <path d="M4.5 20h15" />
    </>
  ),
  "pickup-window": (
    <>
      <rect x="3.5" y="4.5" width="17" height="15.5" rx="1.5" />
      <path d="M3.5 9h17M7.5 14.5h6M11.5 12.5l2 2-2 2" />
    </>
  ),
  "partner-truck": (
    <>
      <path d="M2.5 16.5V7h11v9.5M13.5 10h4l3 3.2v3.3" />
      <circle cx="7" cy="17.5" r="1.75" />
      <circle cx="17" cy="17.5" r="1.75" />
    </>
  ),
  "pickup-ticket": (
    <>
      <path d="M3.5 7h17v3.2a1.8 1.8 0 0 0 0 3.6V17h-17v-3.2a1.8 1.8 0 0 0 0-3.6Z" />
      <circle cx="15" cy="12" r="3" />
      <path d="M15 10.4V12l1 .8M7 10.5h3M7 13.5h3" />
    </>
  ),
  "domain-flag": (
    <>
      <path d="M6 21V3.5M3.5 21h5M6 4.5h12l-2.5 3.5L18 11.5H6" />
    </>
  ),
  "rca-card": (
    <>
      <rect x="3.5" y="3.5" width="12" height="17" rx="1.5" />
      <path d="M7 8h5M7 11.5h3" />
      <circle cx="16" cy="15.5" r="3.2" />
      <path d="m18.4 18 2.3 2.4" />
    </>
  ),
};

export function ObjectGlyph({ id, size = 16, className }: { id: string; size?: number; className?: string }) {
  const glyph = GLYPHS[id];
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={(iconStroke(size) * 24) / size}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
      data-object={id}
    >
      {glyph ?? <path d="M12 7.5 20 12l-8 4.5L4 12Z" />}
    </svg>
  );
}
