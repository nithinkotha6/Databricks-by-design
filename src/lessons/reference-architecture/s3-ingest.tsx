import { makeBuildStep } from "./build-step";
import { RowsCard } from "./cards";
import { roof, VIEW } from "./model";

/* Step 3 · Mechanism: ingest: Lakeflow Connect for SQL Server, Auto Loader for files, Event Hubs for IoT events. The Qlik depot is an optional illustrative scenario. */

export const step3 = makeBuildStep({
  n: 3,
  zone: "Ingest",
  station: VIEW.ingest,
  parts: ["lakeflow-connect", "auto-loader", "event-hubs"],
  labels: { "lakeflow-connect": "Build Lakeflow Connect", "auto-loader": "Build Auto Loader", "event-hubs": "Build Event Hubs" },
  toggles: [{ key: "qlik", off: "Illustrative: add Qlik", on: "Illustrative: remove Qlik" }],
  legend: ["supplier-truck", "receiving-dock", "message-rail", "source-depot", "landing-lot"],
  cardRect: [330, 90, 700, 330],
  plates: (c) => [
    ...(c.standing.includes("lakeflow-connect") ? [{ id: "lc", at: roof("lakeflow-connect"), dx: 20, dy: -40, factory: ["SUPPLIER TRUCK", "SQL SERVER CHANGES"], technical: ["Lakeflow Connect", "SQL Server connector"] }] : []),
    ...(c.standing.includes("auto-loader") ? [{ id: "al", at: roof("auto-loader"), dx: 30, dy: -28, factory: ["RECEIVING DOCK", "EACH FILE ONCE"], technical: ["Auto Loader", "cloudFiles · checkpoint"] }] : []),
    ...(c.standing.includes("event-hubs") ? [{ id: "eh", at: roof("event-hubs"), dx: 40, dy: 48, factory: ["MESSAGE RAIL", "IOT EVENTS AS A STREAM"], technical: ["Azure Event Hubs", "Kafka endpoint"] }] : []),
    ...(c.on.qlik ? [{ id: "qlik", at: roof("qlik-replicate"), dx: 60, dy: -20, factory: ["QLIK DEPOT", "ILLUSTRATIVE SCENARIO"], technical: ["Qlik Replicate", "writes change files · illustrative"] }] : []),
  ],
  card: (c) => (
    <RowsCard
      title="THREE WAYS IN · ILLUSTRATIVE NAMES"
      rows={[
        { factory: "SQL Server to Lakeflow Connect: reads the database's changes and writes Unity Catalog tables", technical: "Lakeflow Connect · SQL Server\nconnection + ingestion pipeline\n-> contoso.bronze", off: !c.standing.includes("lakeflow-connect") },
        { factory: "Files to Auto Loader: each new file once, tracked in the checkpoint", technical: "FROM STREAM read_files(\n  'abfss://landing@contosolake.dfs.core.windows.net/partner/',\n  format => 'json')", off: !c.standing.includes("auto-loader") },
        { factory: "IoT events to Event Hubs: a stream read through the Kafka endpoint", technical: "format('kafka')\nkafka.bootstrap.servers =\n  <namespace>.servicebus.windows.net:9093", off: !c.standing.includes("event-hubs") },
        { factory: "Qlik scenario: Qlik Replicate writes SQL Server change files to the landing zone, and Auto Loader reads them", technical: "Qlik Replicate (illustrative) -> change files\n-> landing_zone -> Auto Loader", off: !c.on.qlik },
      ]}
    />
  ),
});
