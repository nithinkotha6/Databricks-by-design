import { ENGINE, delta, type ChangeRow } from "../delta-pipeline-artifacts";

/*
 * The real captured change feed of Track 08 (../delta-pipeline-artifacts, written by tools/track0809-artifacts/make_delta.py): a real Delta Lake run on a
 * laptop: `table_changes` rows, the `_change_data` folder before and after `VACUUM ... RETAIN 0 HOURS`, and the errors raised. Absent when it was not captured
 * (`REAL_CDF` is then null and the lesson labels its own rows as computed by its model).
 */

export interface RealCdf {
  readonly rows: readonly ChangeRow[];
  readonly sql: string;
  readonly provenance: string;
  readonly folderBefore: readonly string[];
  readonly folderAfter: readonly string[];
  /** The error `table_changes` raised after the VACUUM. */
  readonly afterVacuumError: string | null;
  /** The error raised reading from a version before the feed was enabled. */
  readonly beforeEnabledError: string;
}

const cf = delta()?.changeFeed;

export const REAL_CDF: RealCdf | null = cf
  ? {
      rows: cf.tableChanges,
      sql: "SELECT order_id, price, region, seq, _change_type, _commit_version, _commit_timestamp FROM table_changes('silver_orders_cdf', 0)",
      provenance: `Captured from a real run of open-source Delta Lake ${ENGINE.delta?.deltaVersion ?? ""} on Apache Spark ${ENGINE.delta?.sparkVersion ?? ""} (local mode, a laptop). Databricks output has more detail.`,
      folderBefore: cf.folderBeforeVacuum,
      folderAfter: cf.folderAfterVacuum,
      afterVacuumError: cf.afterVacuum.tableChangesFromVersion0.error,
      beforeEnabledError: cf.beforeEnabled.error,
    }
  : null;
