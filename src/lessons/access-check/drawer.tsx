"use client";

import type { ReactNode } from "react";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { JsonViewer } from "@/components/lesson/JsonViewer";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { AUDIT_SOURCE } from "../security-office";
import { auditRow, CREDENTIAL_ENDPOINT, OPERATION_OPTIONS, requestBody, responseBody, SOURCE_LINE, sasQuery, TABLE_PATH, type Operation } from "./model";
import { useAccess } from "./store";

/*
 * The artifacts behind step 5's Inspect drawer, each a tab: the Temporary Table Credentials request and response (REST API reference), the
 * query parameters of an Azure user delegation SAS (Azure Storage docs) and the matching `system.access.audit` row (audit-log reference).
 * Nothing here was captured: every shape is from the docs and every value is a placeholder.
 */

const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <table className="w-full border-collapse type-mono-xs text-text-primary">
    <thead>
      <tr className="text-left text-text-secondary">
        {head.map((h) => (
          <th key={h} className="border-b border-border-subtle py-1 pr-3 font-normal">
            {h}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((cells, i) => (
        <tr key={i}>
          {cells.map((cell, j) => (
            <td key={j} className="border-b border-border-subtle/60 py-1 pr-3 align-top">
              {cell}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

function OperationPicker() {
  const op = useAccess((s) => s.op);
  const set = useAccess((s) => s.set);
  return (
    <SegmentedControl<Operation> label="operation" height={32} segmentWidth={104} value={op} onChange={(v) => set({ op: v })} options={OPERATION_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
  );
}

function RequestPanel() {
  const op = useAccess((s) => s.op);
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">
        {SOURCE_LINE} <span className="text-text-primary">{CREDENTIAL_ENDPOINT}</span>
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <OperationPicker />
        <p className="type-mono-xs text-text-secondary">
          request body: <span className="text-text-primary">{requestBody(op)}</span>
        </p>
      </div>
      <JsonViewer
        lines={[responseBody(op)]}
        caption={`Response: the Azure fields. expiration_time is epoch milliseconds (the reference's own example shows 0). url is the storage path the credential opens (illustrative path). ${op === "READ" ? "READ returns a read-only credential." : "READ_WRITE returns a credential with write permissions."} The other clouds' fields (aws_temp_credentials, gcp_oauth_token, r2_temp_credentials) and azure_aad are left out.`}
      />
    </div>
  );
}

function SasPanel() {
  const op = useAccess((s) => s.op);
  const params = sasQuery(op);
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">
        {SOURCE_LINE} Parameters of an Azure user delegation SAS (Azure Storage docs); the Databricks response returns the token as one string, <span className="text-text-primary">sas_token</span>, for the folder <span className="text-text-primary">{TABLE_PATH.replace(/^abfss:\/\//, "")}</span>.
      </p>
      <Table head={["parameter", "SAS field", "value (placeholder)", "what it means"]} rows={params.map((p) => [<span key="k" className="text-code-keyword">{p.key}</span>, p.optional ? `${p.field} (optional)` : p.field, p.value, p.means])} />
      <p className="type-mono-xs text-text-secondary">
        Why it is path-scoped and short-lived: <span className="text-text-primary">sr</span> and <span className="text-text-primary">sdd</span> limit it to a folder, <span className="text-text-primary">se</span> ends it, and the holder gets only what <span className="text-text-primary">sp</span> allows and the signing identity is itself allowed (the intersection). The docs do not say which <span className="text-text-primary">sr</span> Databricks issues: <span className="text-text-primary">d</span> here illustrates path scope.
      </p>
    </div>
  );
}

function AuditPanel() {
  const op = useAccess((s) => s.op);
  return (
    <JsonViewer
      lines={[JSON.stringify(auditRow(op))]}
      caption={`${AUDIT_SOURCE} The documented event: "logged whenever a temporary credential is granted for a table". Documented columns only; the table's request_params also carry credential_id, credential_type, credential_kind and is_permissions_enforcing_client.`}
    />
  );
}

export const credentialTabs = (): DrawerTab[] => [
  { id: "credential", label: "Credential", content: <RequestPanel /> },
  { id: "sas", label: "SAS token", content: <SasPanel /> },
  { id: "audit", label: "Audit row", content: <AuditPanel /> },
];
