import type { PanelSpec } from "../kit";

/*
 * Lesson 01.03 · Control Plane & Compute Plane: the teaching-panel copy. Mirrors docs/learning-map.md (entry 01.03). Facts come from the Azure Databricks docs: High-level architecture
 * (control plane, classic and serverless compute plane, workspace storage), Deploy Azure Databricks in your Azure virtual network (VNet injection: host and container subnets, two IPs
 * per node, /26 or larger, sizes fixed after deployment, the managed resource group), Subnet sizing (addresses minus five), Secure cluster connectivity (the cluster initiates the
 * connection to the relay) and the clusters API (state, state_message, termination_reason.code). The five control-plane services come from the learning map. Quota and subnet sizes,
 * VM size, start-up times and the error message text are ILLUSTRATIVE or placeholders and are labelled so on screen. The Synapse Bridge card and the step-7 note are generated from the
 * learning map, not written here.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Azure Databricks runs from two places. The **control plane** is the head office: the services that decide, schedule and keep the catalog. Databricks runs it in Databricks' own Azure account. The **compute plane** is where your data is processed."],
      ["para", "There are two kinds of compute plane. In the **classic** one the machines run in your Azure subscription, inside your own network: the fenced land. In the **serverless** one Databricks runs the machines for you in its account, in the same region as your workspace: the turnkey hall."],
      ["para", "Pick a part of the map to see who runs it. Our data stays in the storage account `contosolake`, in your subscription, whichever plane does the work."],
      ["note", "Real name", "The head office is the **control plane**, the fenced land is the **classic compute plane** and the turnkey hall is the **serverless compute plane**."],
    ],
    log: ["● The map: Databricks' side and your subscription", "● Head office, turnkey hall and your fenced land", "✓ Three places, two owners"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "The control plane is a set of services Databricks runs for every workspace: the **web app** you click in, the **APIs** that tools call, the **job scheduler**, the **cluster manager** and **Unity Catalog**, which knows every table and who may read it."],
      ["para", "Pick a request. The cabinets light in the order it passes through them. A notebook needs the web app and the APIs. A cluster request goes on to the cluster manager. A nightly job starts at the scheduler, which asks the cluster manager for compute. A table read is checked by Unity Catalog."],
      ["para", "These services decide and schedule. They do not run your queries, and your table files are not in this building. The work happens in the compute plane, next."],
      ["note", "Real name", "The control plane lives in the Azure Databricks account, not in yours. The five services are this lesson's picture of what it contains."],
    ],
    log: ["● A request arrives at the head office", "● The first service answers", "● The next service takes over", "✓ Decided and scheduled: no data moved"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "In the **classic compute plane** the compute runs in your own Azure subscription, in a virtual network (**VNet**) that you provide. The fence is that boundary: everything inside is yours to network and to pay for."],
      ["para", "The VNet needs two subnets set aside for the workspace: a **host** subnet (also called the public subnet) and a **container** subnet (the private subnet). Every cluster node takes one IP address in each, so the smaller subnet caps how many nodes can run. Each should be `/26` or larger, and their size cannot be changed after the workspace is deployed."],
      ["para", "Databricks creates the VMs, disks and network cards in a **managed resource group** that you cannot change. With secure cluster connectivity the nodes have no public IPs and the VNet needs no open inbound ports: each cluster dials out to a relay in the control plane."],
      ["note", "Real name", "Deploying the workspace into your own VNet is called **VNet injection**. The subnets are named **container** (private) and **host** (public)."],
    ],
    log: ["● Your subscription: a fence around your land", "● The VNet and its two subnets", "● The managed resource group waits for VMs", "✓ Nothing runs yet: no cluster"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "Press **Start cluster**. The control plane's cluster manager asks Azure for one VM per node: a driver and its workers. Each VM takes one IP address in each subnet and some of your vCPU quota."],
      ["para", "When the VMs are up, the **Databricks Runtime** boots on them and each node connects out to the control plane through the relay. The driver starts, then each worker registers with it. Only then is the cluster ready to run work."],
      ["para", "Each node here is an 8-vCPU VM (`Standard_E8ds_v4`, as in the factory tour). The quota and subnet sizes are illustrative."],
      ["note", "Real name", "A cluster on the Compute page. The clusters API reports its state as `PENDING` while it launches and `RUNNING` when it is ready. Timings in the scene are illustrative."],
    ],
    log: ["● Start cluster: the control plane asks for VMs", "● Each VM takes two IP addresses", "● The runtime boots on every VM", "● The driver starts", "● Workers register with the driver", "✓ Cluster running"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "With **serverless compute**, Databricks runs the machines in its own account, in the same region as your workspace. You never see them in your subscription, and you do not pick VM types or size subnets for them."],
      ["para", "Databricks keeps warm capacity ready on the standby pad, so a request is handed capacity straight away instead of waiting for VMs to start. Run the same request on classic and on serverless and compare the wait."],
      ["para", "Your data does not move in. Serverless compute still reads your own storage account, and Unity Catalog still decides who may read what. How serverless compute reaches your storage is a network setting you configure."],
      ["note", "Real name", "**Serverless compute**. The waits shown (about 4 minutes for classic, seconds for serverless) are illustrative, not a promise: real start-up times depend on the compute type and your settings."],
    ],
    log: ["● A request reaches the control plane", "● Classic: VMs are requested and booted · Serverless: capacity is handed out", "✓ Compute ready · the data stayed in your storage"],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "Two storage accounts sit in your subscription. **contosolake** (ADLS Gen2) holds your data: the Delta tables and files. The **workspace storage account** holds the workspace's own system data. Open the storage view and pick a row."],
      ["para", "Whichever plane runs the work, your table files stay in your storage account. The control plane keeps metadata, such as table names and permissions, and Unity Catalog uses a storage credential to reach the files."],
      ["para", "The workspace storage account is Databricks' to manage: do not delete or modify it, because the workspace depends on it."],
      ["note", "Real name", "The **workspace storage account** holds workspace system data, the default workspace catalog (if Unity Catalog was enabled automatically) and the legacy DBFS root. Its name is generated, so the row shows a placeholder."],
    ],
    log: ["● Two storage accounts, both in your subscription", "● contosolake: your data", "✓ Workspace storage account: system data"],
  },
  7: {
    kind: "Break it",
    blocks: [
      ["para", "Your side has to supply two things for every node: **vCPU quota** and **free IP addresses**. Press **Start cluster** and watch which one runs out first. The cluster in this model needs all its nodes: if one is refused, it never starts."],
      ["para", "Each node needs 8 vCPUs of quota and one IP in each subnet. A `/28` subnet has 16 addresses, Azure reserves five, so 11 nodes fit. Quota is checked as each VM is requested, so the smaller limit stops the launch. Change the subnet, the quota or the number of workers and press the button again."],
      ["para", "A refused node ends the launch as `TERMINATED`, with a termination code. Raising the quota is a request to Azure. The subnet is different: its size is fixed when the workspace is deployed, so the choice here shows what a workspace built with that size would allow."],
      ["note", "Watch for", "The message text is a placeholder. The shape and the codes `AZURE_QUOTA_EXCEEDED_EXCEPTION` and `SUBNET_EXHAUSTED_FAILURE` come from the Azure Databricks clusters API. The quota and subnet sizes are illustrative."],
    ],
    log: ["● Start cluster: VMs are requested", "● A request is refused", "✕ The cluster never starts"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "**Databricks runs** the control plane and the serverless compute plane. **You own** the subscription, the VNet and its subnets, the vCPU quota and your storage accounts. Classic compute runs on your land and serverless in Databricks' hall; both take their orders from the head office."],
      ["para", "When a cluster will not start, look at your side first: quota, then subnet addresses."],
      ["recap", "Drop each idea on the part of the map it belongs to."],
      ["note", "Real name", "Control plane, classic compute plane, serverless compute plane, VNet injection and the workspace storage account."],
    ],
    log: ["● Recap: who runs what, who owns what", "✓ Two planes, one platform · 8 of 8 steps"],
  },
};

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["control plane", "classic compute plane", "serverless compute plane", "Azure subscription"],
  2: ["web application", "REST API", "job scheduler", "cluster manager", "Unity Catalog"],
  3: ["VNet injection", "host subnet", "container subnet", "managed resource group", "secure cluster connectivity"],
  4: ["Databricks Runtime", "driver", "workers", "vCPU quota", "PENDING"],
  5: ["serverless compute", "warm capacity", "Unity Catalog", "workspace region"],
  6: ["ADLS Gen2", "workspace storage account", "storage credential", "DBFS root"],
  7: ["AZURE_QUOTA_EXCEEDED_EXCEPTION", "SUBNET_EXHAUSTED_FAILURE", "termination_reason", "TERMINATED"],
  8: ["control plane", "classic compute plane", "serverless compute plane", "VNet injection"],
};
