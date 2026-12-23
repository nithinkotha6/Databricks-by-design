import type { PanelSpec } from "../kit";

/*
 * Lesson 13.02 · Environments and jobs-as-code: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 13.02). The Synapse bridge card is generated
 * from the learning map, not written here. Facts checked against "What are Declarative Automation Bundles?", "Declarative Automation Bundles configuration",
 * "deployment modes", "Specify a run identity for a bundle workflow", "Substitutions and variables", the `bundle` CLI commands, "Workspace-catalog binding" and
 * "Unity Catalog best practices" (learn.microsoft.com/azure/databricks). The bug, the tests, the names of the people and service principals and the hand edit
 * are illustrative.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A change to a pipeline should not be tried on the data your reports read. So code runs in more than one place before prod. The usual layout is three **environments**: dev, test and prod."],
      ["para", "Run it. With only a prod hall, the change walks straight into prod, and if it has a bug the reports see it. Switch to dev first: the change is tried in dev, then in test, and the tests catch the bug before prod. The bug and the tests here are **illustrative**."],
      ["para", "Each environment is a hall of its own: a separate workspace. The next steps show how the halls, their data and their code are laid out."],
      ["note", "Real name", "An **environment** is a convention, not a product object. In this lesson it is one workspace plus one catalog. Dev, test and prod are common names; the docs suggest catalogs that match an environment scope."],
    ],
    log: ["● A change leaves the repo", "▲ It is about to run somewhere", "✓ The result depends on where it ran first"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Each environment gets its own **workspace**: its own jobs, notebooks, compute and workspace permissions. A mistake in the dev workspace cannot change a prod job."],
      ["para", "The three workspaces do not mean three directories. In one region they share one **metastore**, the Unity Catalog directory. You can have only one metastore per region, and every workspace in that region shares it."],
      ["para", "Ask from each hall: the same directory answers. Now put prod in another region. It cannot attach to this metastore, so it needs one of its own. Sharing data between regions uses Delta Sharing (lesson 13.03). The region and names are **illustrative**."],
      ["note", "Real name", "**Workspace** and **metastore**. Databricks recommends one regional metastore for every software development lifecycle scope: dev, test and prod."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "By default, every catalog in the metastore can be opened from every workspace attached to it. For environments that is too open: prod data should be reachable from prod."],
      ["para", "So each environment gets its own **catalog**: `contoso_dev`, `contoso_test` and `contoso` for prod. A **workspace-catalog binding** limits a catalog to the workspaces you list. A workspace that is not bound is denied, even for a user who holds `SELECT`."],
      ["para", "Look from the dev hall with the catalogs Open: `contoso` answers. Switch to Bound to hall and it is shut. Which catalog is bound to which hall is the course's **illustrative** layout."],
      ["note", "Real name", "The binding is set by the catalog owner, a metastore admin or a user with `MANAGE`. A bound workspace can also be limited to read-only access. A catalog that is not bound to your workspace drops out of its information schema and Catalog Explorer."],
    ],
    log: [],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "Declarative Automation Bundles (formerly Databricks Asset Bundles) describe a project as files: its jobs and pipelines, its notebooks and code, and the settings for each environment. The project is deployed as one **bundle**."],
      ["para", "The Databricks CLI validates, deploys and runs it. Each **target** in the bundle is an environment, and `databricks bundle deploy -t <target>` creates or updates the bundle's jobs there. One bundle gives a different result per target: its catalog, its job name, who it runs as."],
      ["para", "Pick a target and deploy. A copy of the bundle rides to that hall and unrolls; the source stays in Git. In dev, the docs say the job name gets a `[dev <you>]` prefix and schedules are paused."],
      ["note", "Real name", "A **bundle** is a project with a `databricks.yml` at its root. The jobs it deploys are Lakeflow Jobs (lesson 10.01). Bundles also deploy Lakeflow pipelines and other resources."],
    ],
    log: [],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **CI/CD pipeline** runs the same bundle through stages, in order. Each stage must pass before the next one starts: validate the files, deploy to dev, run the tests, deploy to prod."],
      ["para", "Each stage is a CLI command. In this scenario the CI/CD pipeline signs in as a service principal, `sp-contoso-cicd`, not as a person. Prod only ever receives a bundle that has already passed."],
      ["para", "Make a stage fail, then run it. The failed gate gets hazard stripes and blocks everything after it: prod is never touched. The stages and the tests are an **illustrative scenario**."],
      ["note", "Real name", "`databricks bundle validate`, `bundle deploy -t <target>` and `bundle run -t <target> <job>` are the commands. `bundle run` waits for the run to finish unless you pass `--no-wait`. The CI tool that runs them is your choice."],
    ],
    log: [],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "This is the file that makes a bundle. `bundle` names it. `resources` lists what to deploy. `targets` lists where, one entry per environment, with that environment's workspace, variables, mode and run identity."],
      ["para", "Look at `run_as`. In test and prod the job runs as the service principal `sp-nightly-etl`, whoever deployed it. Pick a key in the file or in the control panel and watch the campus follow."],
      ["para", "It is a **sample, shape from the Azure Databricks docs**. Hosts and ids are placeholders. It was not run through `databricks bundle validate`, and the compute settings are left out."],
      ["note", "Real name", "`run_as` takes a `user_name` or a `service_principal_name`. The docs say that when the deployer and `run_as` differ, the deployer needs CAN_USE on the service principal."],
    ],
    log: [],
  },
  7: {
    kind: "Break it",
    blocks: [
      ["para", "Someone fixes a prod job in the workspace UI and changes `timeout_seconds`. Git and the bundle still say something else, so prod and Git now disagree. That is **drift**, and nothing in Git records the edit. The edit and its values are **illustrative**."],
      ["para", "The next deployment puts the bundle's configuration back. The docs say a deployment updates a resource that already exists in the workspace to match the bundle, so the hand edit is lost. They do not say whether a bundle-deployed job warns on a UI edit, so this lesson does not claim it does."],
      ["para", "Try the ways. Edit in the prod UI and deploy: overwritten. Edit in the UI and never deploy: prod and Git stay different until the next deployment. Change it in Git and deploy: the change reaches prod and was reviewed on the way."],
      ["note", "Real name", "**Drift**: the deployed job differs from the bundle in Git. Dashboards are a documented exception: a deployment stops if a dashboard was changed in the workspace after the last deployment, unless you pass `--force`."],
    ],
    log: [],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Everything is in Git: the code, the job definitions and the settings for each environment. A bundle packs them as one unit."],
      ["para", "A CI/CD pipeline deploys that bundle to each environment in turn. Each environment is a workspace and a catalog bound to it, and all of them share one regional metastore. Prod jobs run as a service principal, not as a person."],
      ["recap", "Drop each idea on the part of the campus it describes."],
      ["note", "Note", "Next: lesson 13.03 shows how other teams, or other companies, can read your tables without copies."],
    ],
    log: ["● Recap: Git, bundle, CI/CD pipeline, workspaces, catalogs, one metastore, a service principal", "✓ Everything in Git, deployed by a pipeline · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["workspace", "environment", "dev · test · prod"],
  2: ["workspace", "metastore", "one per region"],
  3: ["catalog", "workspace-catalog binding", "isolation mode", "MANAGE"],
  4: ["Declarative Automation Bundles", "databricks bundle deploy", "target", "databricks.yml"],
  5: ["databricks bundle validate", "databricks bundle deploy -t", "databricks bundle run -t", "service principal"],
  6: ["databricks.yml", "targets", "resources", "run_as", "mode"],
  7: ["drift", "databricks bundle deploy", "timeout_seconds", "Git"],
  8: ["Git", "bundle", "CI/CD pipeline", "workspace", "catalog", "metastore", "service principal"],
};
