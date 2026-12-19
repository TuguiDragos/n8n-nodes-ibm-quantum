<!--
  README for n8n-nodes-ibm-quantum
  Banners and screenshots live in readme-assets/ so they never collide with dist/ or the node sources.
  Every banner is a plain SVG with CSS keyframes: no build step, no dependencies.
-->

<img src="./readme-assets/hero.svg" alt="n8n-nodes-ibm-quantum, a Bell state measured on ibm_kingston" width="100%" />

<p align="center">
  <a href="https://docs.n8n.io/integrations/community-nodes/installation-and-management"><img alt="Verified n8n community node" height="25" src="https://img.shields.io/badge/n8n-verified%20community%20node-161826?style=flat&logo=n8n&logoColor=9184D9&labelColor=161826" /></a>
  <a href="https://www.npmjs.com/package/n8n-nodes-ibm-quantum"><img alt="npm" height="25" src="https://img.shields.io/npm/v/n8n-nodes-ibm-quantum?style=flat&logo=npm&logoColor=9184D9&label=npm&color=161826&labelColor=161826" /></a>
  <a href="https://github.com/TuguiDragos/n8n-nodes-ibm-quantum/actions/workflows/ci.yml"><img alt="CI" height="25" src="https://img.shields.io/github/actions/workflow/status/TuguiDragos/n8n-nodes-ibm-quantum/ci.yml?branch=main&style=flat&label=CI&logo=githubactions&logoColor=9184D9&color=161826&labelColor=161826" /></a>
  <a href="#install"><img alt="Node 26 LTS" height="25" src="https://img.shields.io/badge/node-26%20LTS-161826?style=flat&logo=nodedotjs&logoColor=9184D9&labelColor=161826" /></a>
</p>

<p align="center"><sub>Unofficial, community-maintained node. Not affiliated with, endorsed by, or sponsored by IBM. IBM Quantum and Qiskit are trademarks of International Business Machines Corporation.</sub></p>

Build quantum circuits, run them on real IBM Quantum hardware and read the results, all inside n8n.

The node is verified by n8n, so it installs on n8n Cloud as well as on self-hosted n8n. It has no
runtime dependencies: no Qiskit, no quantum library, nothing to compile. Circuits travel as
OpenQASM 3 text, or as QPY when you make them with Qiskit. Your IBM Cloud API key is exchanged for a
short-lived IAM token that n8n caches and renews for you.

<br>

---

## What it does

The package adds three entries to the n8n picker. Each one carries the **(Unofficial)** marker, so
nobody mistakes it for something IBM publishes.

| node | type | what it is for |
| :-- | :-- | :-- |
| **IBM Quantum (Unofficial)** | action | Every operation below |
| **IBM Quantum (Unofficial) Trigger** | polling trigger | Starts a workflow when a job reaches a final state, with the failure reason when there is one |
| **IBM Quantum (Unofficial) Tool** | AI Agent tool | The same operations, for a model to call. n8n builds it from the action node, so it needs no setup of its own |

A fourth node, the retired Error Trigger, still ships so that old workflows keep running. It is
hidden from the panel.

36 operations across 6 resources:

| resource | operations |
| :-- | :-- |
| **Backend** | Get Many, Get Configuration, Get Defaults, Get Properties, Get Status, Get Least Busy (by queue length or by the wait IBM estimates) |
| **Circuit** | Build (from a gate list, with symbolic parameters), Import OpenQASM 3 |
| **Job** | Submit to Sampler, Submit to Estimator, Submit to Noise Learner, Get Status, Get Results, Get Logs, Get Metrics, Get Many (with filters, or every job with Return All), Get Many Tags, Update Tags, Cancel, Delete |
| **Workload** | Get Many (jobs, sessions and batches together, with cursor paging or Return All) |
| **Session** | Create (batch or dedicated), Get, Set Accepting Jobs, Close |
| **Account** | Get Usage, Get Instance, Get Configuration, Get Account Configuration, Get Many Instances, Set Cost Limit, Get Usage Analytics, Get Usage Analytics Grouped, Get Usage Analytics Grouped by Date, Get Usage Analytics Filters, Get API Versions |

Get Many Instances and Set Cost Limit call the IBM Cloud Resource Controller. Every other operation
calls the Qiskit Runtime API.

**Backend dropdowns.** Five of the six **Backend** fields are dropdowns filled from your own
account. Each label shows the processor family and revision, the device status and its queue, for
example `ibm_kingston (Heron r2, online, 290 queued)`. n8n loads the list when you open the node and
again when you choose **Refresh List** in the field menu. It does not poll, so the numbers are a
snapshot, not a live reading. To type or compute a name instead, switch the field to
**Expression**, for example to use the backend an earlier Get Least Busy picked. Only the bare name
is saved, so nothing breaks when a label changes.

**Calibration data.** **Get Properties** and **Get Configuration** take an optional
**Calibration ID**. Every job reports the calibration it ran with as `calibration_id`, in the Submit
output and in Job › Get Status. Pass that value here to get the device data from that calibration
instead of the current one, which is what reproducing an experiment needs. Get Properties also
takes **Updated Before**, which asks for the properties as they were last updated before a given
time, alone or together with Calibration ID. Leave both empty to get the current calibration.

<p align="center">
  <img src="./readme-assets/01-trigger-picker.png" alt="Searching for Quantum in the n8n trigger picker returns one IBM Quantum entry" width="620">
</p>
<p align="center"><sub>One entry in the trigger picker. The retired Error Trigger is hidden, so there is nothing to choose between.</sub></p>

<p align="center">
  <img src="./readme-assets/02-actions-top.png" alt="Node details panel listing five triggers and the Account actions, as the panel read on 0.5.0" width="345">
  <img src="./readme-assets/03-actions-mid.png" alt="The same panel scrolled to the Backend, Circuit and Job actions" width="345">
</p>
<p align="center"><sub><b>Triggers (5)</b> and <b>Actions (33)</b> in one entry: the five job states on the left, then Account, Backend, Circuit and Job as you scroll, with Session and Workload below. The pictures show version 0.5.0. Version 0.6.0 added three Account actions, for 36 today.</sub></p>

<br>

---

## Install

n8n has verified this package, so it installs from the nodes panel, on n8n Cloud as well as on
self-hosted n8n. Open the nodes panel, search for **IBM Quantum** and install it from the community
results. Installing by the package name `n8n-nodes-ibm-quantum` from **Settings › Community Nodes**
works only on n8n 2.x, or on n8n 3 with `N8N_UNVERIFIED_PACKAGES_ENABLED` set to true.

**You need**

- An IBM Cloud account with access to the IBM Quantum Platform
- An IBM Cloud API key
- The Cloud Resource Name (CRN) of your Qiskit Runtime instance
- n8n on a version that supports community nodes, running on the Node.js it requires:

| n8n | Node.js |
| :-- | :-- |
| n8n 3.6 and later (December 2026) | Node.js 26 LTS |
| n8n 2.36 up to 3.5 | Node.js 24 |
| n8n 2.35 and older | Node.js 22, version 22.22 or newer |

The package itself runs on all three.

### Settings on self-hosted n8n

These environment variables decide whether community packages load at all:

| variable | default | what it does |
| :-- | :-- | :-- |
| `N8N_COMMUNITY_PACKAGES_ENABLED` | on | Off disables verified and unverified packages alike |
| `N8N_VERIFIED_PACKAGES_ENABLED` | on | Shows the packages n8n has verified, such as this one, in the nodes panel search |
| `N8N_UNVERIFIED_PACKAGES_ENABLED` | off since n8n 3.0, on before it | Allows installing and loading packages n8n has not verified |
| `N8N_COMMUNITY_PACKAGES_PREVENT_LOADING` | off | Stops community packages from loading, for an instance that a faulty node keeps from starting |
| `N8N_COMMUNITY_PACKAGES_REGISTRY` | `https://registry.npmjs.org` | The npm registry packages are installed from |
| `N8N_COMMUNITY_PACKAGES_AUTH_TOKEN` | empty | A token for that registry |
| `N8N_REINSTALL_MISSING_PACKAGES` | off | Reinstalls community packages that are missing when n8n starts |
| `N8N_COMMUNITY_PACKAGES_MANAGED_BY_ENV` with `N8N_COMMUNITY_PACKAGES` | off | Since n8n 2.21.0. At every start, n8n installs the packages on the list, corrects their versions and uninstalls the others. The community packages screen is locked while it is on |

The n8n 3.0 default does not affect this package, because it is verified. There is one catch: n8n
verifies each release on its own, so a version newer than the latest one n8n lists counts as
unverified until that listing catches up.

If you install the package through `N8N_COMMUNITY_PACKAGES`, name the version and its checksum:

```json
[{"name":"n8n-nodes-ibm-quantum","version":"<version>","checksum":"<integrity>"}]
```

`npm view n8n-nodes-ibm-quantum@<version> dist.integrity` prints the checksum. Without the two,
n8n looks the checksum up on api.n8n.io at every start, and with unverified packages off it refuses
to start when that lookup times out. An n8n 3.6.8 did exactly that on 2026-12-18, with the package
already installed. The n8n page
[environment variables for nodes](https://docs.n8n.io/deploy/host-n8n/configure-n8n/basic-configuration/use-environment-variables/nodes)
describes most of these variables.

<br>

### Credentials

Create an **IBM Quantum API** credential with four fields.

| field | where it comes from |
| :-- | :-- |
| **API Key** | [IBM Cloud, Manage &rsaquo; Access (IAM) &rsaquo; API keys](https://cloud.ibm.com/iam/apikeys). Copy it immediately, it is shown once. The node exchanges it for a short-lived IAM token at request time. |
| **Instance CRN** | The [IBM Quantum Platform instances page](https://quantum.cloud.ibm.com/instances). Starts with `crn:v1`, sent as the `Service-CRN` header. It also carries your account id as its `a/<account id>` field, which **Account &rsaquo; Get Account Configuration** reads from it, so nothing else needs typing in. |
| **Region** | US East or EU (Germany), matching your instance. This picks the API host, and the two are separate. The region belongs to the instance, not to the credential: measured against the EU host with a US East CRN, authentication succeeds and only the instance is missing. |
| **API Version** | The date in the `IBM-API-Version` header, which selects the response schema. Defaults to `2026-04-15`, the only version IBM does not list as deprecated; change it only when [the IBM REST API reference](https://quantum.cloud.ibm.com/docs/en/api/qiskit-runtime-rest) calls for a newer one. The action node checks the field before its first request to IBM: a value that is not a real date fails immediately with a message naming the field, and an older date that IBM still serves logs a warning, which the editor also shows under the output of the node, rather than blocking a credential that works today. The triggers and the backend list refuse only a value that is not a date. Every version before `2026-04-15` has a published sunset during 2027. |

The credential ships a test that calls the backends endpoint with all four fields, so a wrong key, CRN or region fails at the **Test** button. The API Version is checked only as far as IBM accepts the header. If you would rather watch it done, the [setup walkthrough](https://youtu.be/6ppR6uCt1_o) covers this screen.

<p align="center">
  <img src="./readme-assets/05-credentials.png" alt="The IBM Quantum API credential in n8n reporting a successful connection test" width="720">
</p>
<p align="center"><sub>All four fields filled, and the green bar after pressing <b>Test</b>. <b>Read our docs</b> opens the table above.</sub></p>

<br>

---

## A first workflow

Four nodes that prepare a Bell state, pick a backend, run the circuit and read the counts.

1. **Circuit › Build.** Number of Qubits `2`, Number of Classical Bits `2`. Add the gates in this
   order: Hadamard on `0`, CNOT / CX on `0,1`, Measure on `0` with Classical Bit `0`, Measure on `1`
   with Classical Bit `1`. It outputs `qasm3`, `numQubits`, `numClbits`, `gateCount` and
   `instructionCount`. Rename the node to `Build`, because step 3 refers to it by name. Otherwise
   n8n names it after the operation, `Build a circuit from gates`.
2. **Backend › Get Least Busy.** Minimum Qubits `2`. Leave **Rank By** on `Queue Length` and
   **Processor Family** empty. It outputs `leastBusy`.
3. **Job › Submit to Sampler.** Backend `={{ $json.leastBusy }}`, OpenQASM 3 Circuit
   `={{ $('Build').item.json.qasm3 }}`, Shots `1024`. It outputs `jobId`.
4. **Job › Get Results.** Job ID `={{ $json.jobId }}`, Poll Interval `5`, Max Wait `300`. It
   outputs the parsed `pubs`, each with its `counts`.

This example uses the textbook `h` and `cx` gates so that it stays readable, and a real QPU does
not run those natively. Sent to hardware as they are, the job fails with `reason_code: 1517` and
still spends quota. Before a hardware run, read [Transpilation](#transpilation), or build the same
Bell state from native gates as shown in
[Building an ISA circuit directly in the node](#building-an-isa-circuit-directly-in-the-node). That
version runs as written.

<p align="center">
  <img src="./readme-assets/06-least-busy.png" alt="Get Least Busy returning ibm_marrakesh with a queue of 3, next to two busier devices" width="720">
</p>
<p align="center"><sub>Step 2 on real devices, before IBM retired <code>ibm_marrakesh</code> on 15 December 2026: <code>ibm_marrakesh</code> wins with 3 queued, against 10 on <code>ibm_fez</code> and 294 on <code>ibm_kingston</code>. Every candidate comes back too. The picture shows version 0.5.0. Since 0.6.0 each candidate also carries its processor family, its revision and the wait IBM estimates in seconds, and <b>Rank By</b> can sort on those figures.</sub></p>

<br>

---

## An end-to-end run

The same four steps, wired up and run on real hardware, plus a manual trigger that starts the run
and two nodes that read the metrics and summarize the answer. Every gate is native, so nothing had
to be transpiled first.

<p align="center">
  <img src="./readme-assets/07-run-overview.png" alt="Seven connected nodes, each with a green success tick, passing one item along the chain" width="860">
</p>
<p align="center"><sub>Build, pick a QPU, submit, wait, read the metrics, summarize. Each node passes one item to the next, and the backend and the circuit are expressions, not typed values.</sub></p>

The node builds the circuit itself. No IBM device runs a Hadamard natively, so it is written as
`rz(pi/2) sx rz(pi/2)`, and the CNOT becomes a `cz` between two of those. That makes twelve gates,
all in the basis set of the device.

<p align="center">
  <img src="./readme-assets/10-circuit-build.png" alt="The Build operation with its gate list, and the generated OpenQASM 3 in the output panel" width="860">
</p>
<p align="center"><sub>Gates go in one row at a time. Out come <code>qasm3</code>, <code>numQubits</code>, <code>numClbits</code>, <code>gateCount</code> and <code>instructionCount</code>. This is the circuit the Sampler receives.</sub></p>

Submit returns a `jobId` at once. **Get Results** then polls until the job reaches a final state
and turns the samples into counts. **Get Metrics** reports what IBM charged, in `usage.value`, in
resource units, with `usage.unit` beside it. It covers the time the QPU is locked for the job,
including about two seconds per sub-job to load it, and leaves out the queue and the compilation.
The figure is final once `usage.status` is `complete`. The older `qpu_charge_time_seconds` field is
deprecated since November 2026.

<p align="center">
  <img src="./readme-assets/08-run-summary.png" alt="The final summary showing 4096 shots split between 00 and 11, and 3 QPU seconds charged" width="860">
</p>
<p align="center"><sub>The result: 2066 <code>00</code> and 1950 <code>11</code> out of 4096 shots, the two correlated outcomes a Bell state should give, plus 53 and 27 shots of real device error. IBM charged <b>3 QPU seconds</b> for it, in the seconds it billed before resource units.</sub></p>

<br>

---

## Long-running jobs

A job on real hardware can wait in the queue for minutes or hours. How you wait for the result
matters.

**Get Results waits inside the running execution.** It checks the job every Poll Interval seconds
until the job finishes or Max Wait runs out, and keeps that execution open the whole time. Each
check asks for the status alone (`exclude_params=true`, as the trigger does), so a job with a
hundred circuits costs a few hundred bytes per check, not the whole payload. That is fine for a
short queue. On a long one it is fragile: if n8n restarts or the run hits a limit, the execution
stops and you see "Execution stopped at this node". IBM offers no push or callback, so something has
to poll. The question is only whether a running execution has to wait for it.

**Get Status is a single check.** It returns the job as IBM stores it, circuit included. Turn off
**Include Circuit Params**, which is on by default, for a lighter answer, for example inside a loop
or when an AI Agent only asks whether a job finished.

### The pattern that holds up

Split submitting from handling the result:

1. One workflow submits the job and ends with the `jobId`. Nothing waits.
2. A second, **active** workflow starts with the **IBM Quantum Trigger**. It polls in the background
   on the n8n scheduler, outside any execution, and fires only when a job reaches a final state.
   Its Get Results returns at once, because the job is already done.

How the trigger works:

- **Poll Times** sets how often it checks, and **Trigger On** picks which final status fires it.
- It runs only while its workflow is active. For a one-off check, use **Fetch Test Event**.
- Each poll asks for finished jobs only, without their circuits (`pending=false`,
  `exclude_params=true`). That keeps the poll light, and a burst of new submissions cannot push a
  finished job out of view.
- **Jobs to Scan** is how many of the newest finished jobs one poll reads. The default is 50. When
  more jobs than that finish between two polls, the older ones never fire, so raise it or poll more
  often.
- The first poll after you activate the workflow only records the finished jobs it sees, so the
  history does not fire.
- The jobs it has already seen are kept in the static data n8n keeps for the workflow, which n8n 3.4
  and later store in their `poller_state` table. After a restart of n8n, the history does not fire again, and a job that finished while n8n was
  down is not lost: the first poll fires the jobs that finished in between, as long as they fit in
  the Jobs to Scan window.
- When several workflows share one instance, set **Tags** on Submit and the same **Tags** filter on
  the trigger, so each workflow reacts only to its own jobs. The filter takes several
  comma-separated tags, and a job must carry all of them to match.

### Alerts on failure

For production alerts, set **Trigger On** to **Failed or Canceled**. It ignores successful runs and
fires on every job that ends Failed or Cancelled, whatever the cause: an instruction the device
cannot run, a circuit IBM cannot parse, a reached cost limit, a session that ends with jobs still
queued, or a cancel from the IBM dashboard. Every
event carries `reason`, `reasonCode` and `reasonSolution` from the job state, next to the job
itself, so the workflow can page an engineer or resubmit to another backend instead of stalling.
The three fields are `null` when the job did not fail, and IBM leaves them empty when a user
cancels the job. A job that IBM cancels itself, for example at the cost limit, carries its reason.

### The old Error Trigger

Earlier releases had a separate trigger for this, **IBM Quantum Error (Unofficial) Trigger**. It is
hidden from the node panel now, but it is still installed, and every workflow that uses it keeps
running unchanged.

**Failed or Canceled** covers the same jobs and carries the same three reason fields, but its
output has another shape. Moving a workflow over means rewriting the expressions that read it:

| | Error Trigger | Trigger, Failed or Canceled |
| :-- | :-- | :-- |
| the job ID | `jobId` | `id` |
| the status | `status`, always lowercase, for example `cancelled` | `status` as IBM wrote it, for example `Cancelled`, and missing if IBM leaves it out |
| the raw job | nested under `job` | spread across the top level |
| the reason fields | `reason`, `reasonCode`, `reasonSolution` | the same three, identical |

Both shapes stay as they are, because changing either would break the workflows already running on
it.

<br>

---

## Sessions and batches

Hybrid loops such as VQE or QAOA submit many circuits in a row and adjust the parameters between
them. Sent as standalone jobs, each one goes back to the general queue. The **Session** resource
avoids that:

1. **Create** a session. It returns a `sessionId`.
2. Put that `sessionId` in the **Session ID** field of each Submit, so the jobs run inside it.
3. **Close** the session at the end, so it stops holding the backend.

| mode | what it does | plans |
| :-- | :-- | :-- |
| **Batch**, the default | Schedules the jobs together, and prioritizes the rest once the first one starts. They may run in parallel and out of submission order | Every plan. The only mode the Open plan allows |
| **Dedicated** | Reserves the backend for low-latency jobs, back to back | Paid plans only. On Open, IBM refuses it with `code 1352`, "You are not authorized to run a session when using the {} plan", where the braces stand for the plan name |

**Time limits.**

- **Max TTL** is the longest a session may live, and IBM caps it per plan: 10 minutes on Open, 8
  hours on the paid plans. The field default of 28800 seconds is the paid ceiling, so on Open a
  batch ends after 10 minutes whatever the field says. When the maximum is reached, IBM ends the
  workload and any job still queued fails.
- A **Dedicated** session that is opened and receives no job for 30 minutes closes on its own.
- Both modes also have an interactive TTL that you cannot set. When it passes with nothing queued,
  the workload is deactivated, not ended, and a later job reactivates it until Max TTL. IBM
  documents that window as 1 minute for a **Batch** on every plan and 60 seconds for a
  **Dedicated** session on the Premium plan, and says an instance may use another value.
  **Session › Get** reports the one in force as `interactive_ttl`, in seconds.

**Ending a session.**

- **Close** acts at once: queued jobs do not run, and a running job finishes.
- Setting **Accepting Jobs** to false is just as final, but the jobs already queued run first. IBM
  then ends the session. It is not a pause: turning the flag back on does not reopen it.

Before a large run, use **Account › Get Usage** to compare `usage_consumed_ru` with
`usage_limit_ru`. IBM has measured usage in resource units (RUs) since November 2026. The
`usage_*_seconds` fields next to them are deprecated and will go away.

IBM offers five plans: Open, Pay-As-You-Go, Flex, Premium and On-Prem. The Open plan gives the
resource unit equivalent of up to 10 minutes, 10 RU, per rolling 28 days, not per calendar month.
One RU is one minute of standard QPU work.

<p align="center">
  <img src="./readme-assets/09-session-actions.png" alt="The action list scrolled to the four Session operations and the Workload operation" width="720">
</p>
<p align="center"><sub>The four Session operations, with Workload underneath, at the end of the action list.</sub></p>

<br>

---

## Building circuits

**Circuit › Build** takes a list of gates and returns an OpenQASM 3 string.

- Each gate has a **Qubits** field, and a gate with angles also has a **Parameters** field. Both
  take comma-separated values.
- A one-qubit gate takes one index, for example `0`.
- A controlled gate takes the control first and the target last, so `0,1` is control 0 and
  target 1.
- Toffoli takes two controls and then the target, `0,1,2`.
- Angles are in radians, or the name of a parameter listed in **Circuit Parameters**. The U gate
  takes exactly three: theta, phi and lambda.
- Measure writes to the classical bit given in **Classical Bit**.
- Delay takes a **Duration** instead: a number followed by `ns`, `us`, `ms`, `s` or `dt`, for
  example `100ns` or `160dt`. A `dt` count must be a whole number.

**Symbolic angles.** **Circuit Parameters** takes comma-separated names, for example `theta,phi`.
Each name is declared as `input float[64] theta;` and can replace any angle in the Parameters field
of a gate. Bind the values when you submit, in the **Parameters** field of the Sampler or
Estimator, as an object: `{"theta": 1.5708, "phi": 0.5}`.

Use the object form whenever you declare more than one name. A bare array is not matched in the
order you declared: the Qiskit OpenQASM 3 importer returns the parameters of a program sorted by
name, and a positional array is bound in that order. So `[1.5708, 0.5]` on `theta,phi` gives `phi`
the first value, and the job runs with the two angles swapped. The output lists `parameterNames` in
declaration order, which is the order of the `input` lines.

### Supported gates

| gate | qubits | params | what it is | on IBM hardware |
| :-- | :-- | :-- | :-- | :-- |
| `id` | 1 | 0 | Identity | accepted, written as nothing, see below |
| `x` | 1 | 0 | Pauli X | runs as-is |
| `sx` | 1 | 0 | Square root of X | runs as-is |
| `y` `z` | 1 | 0 | Pauli Y, Z | transpile first |
| `h` | 1 | 0 | Hadamard | transpile first |
| `s` `sdg` | 1 | 0 | Phase &pi;/2 and its inverse | transpile first |
| `t` `tdg` | 1 | 0 | Phase &pi;/4 and its inverse | transpile first |
| `rz` | 1 | 1 | Rotation about Z | runs as-is |
| `rx` | 1 | 1 | Rotation about X | runs as-is on Heron, fractional |
| `ry` | 1 | 1 | Rotation about Y | transpile first |
| `p` | 1 | 1 | Phase | transpile first |
| `u` | 1 | 3 | Generic single-qubit unitary (theta, phi, lambda) | transpile first |
| `cz` | 2 | 0 | Controlled-Z | runs as-is |
| `rzz` | 2 | 1 | ZZ interaction. The program carries the Qiskit `gate rzz` definition | runs as-is on Heron, fractional |
| `cx` | 2 | 0 | CNOT, control first | transpile first |
| `swap` | 2 | 0 | Swap | transpile first |
| `crx` `cry` `crz` | 2 | 1 | Controlled rotation, control first | transpile first |
| `ccx` | 3 | 0 | Toffoli, two controls then the target | transpile first |
| `measure` | 1 | 0 | Writes to the classical bit you name | runs as-is |
| `reset` | 1 | 0 | Reset to \|0&rang; | runs as-is |
| `delay` | 1 | 0, plus a Duration | Idle for `100ns`, `2.5us`, `1ms`, `1s` or `160dt` | runs as-is |
| `barrier` | any | 0 | Optimization barrier. Leave the qubits empty for the whole register | directive, always fine |

**Runs as-is** means the instruction is in the `basis_gates` of the backend and reaches the hardware
unchanged, so a circuit made only of those needs no transpiler. On a Heron processor that set is
`cz`, `id`, `rz`, `sx` and `x`, plus the fractional `rx` and `rzz`, and measure, reset, delay and
barrier. That is enough to build real circuits.

IBM adds to that set over time. On 2026-09-10 the three devices this project could reach then all
listed `xslow`, which was not there two days earlier. `stdgates.inc` does not define it, so a bare
call to it fails the way a bare `rzz` does and draws the same warning. See
[Building an ISA circuit directly in the node](#building-an-isa-circuit-directly-in-the-node).

Everything marked **transpile first** is outside the `basis_gates` of every IBM backend: a
one-qubit gate the device does not run, or a multi-qubit gate the chip does not run directly. IBM
fails it with `the instruction ... is not supported`. To check a backend, run **Backend › Get Configuration**,
which returns its `basis_gates`.

The three Submit operations read that same field once per OpenQASM 3 submit. They warn about any
instruction that is in neither the basis of the chosen backend nor its `supported_instructions`,
and the warning names that basis. If the configuration cannot be read, the warning falls back to
the Heron set (`cz, id, rx, rz, rzz, sx, x`).

The U gate is written as the OpenQASM 3 builtin `U`, in uppercase. A lowercase `u` is not defined
in `stdgates.inc`, and the IBM parser rejects it.

**Identity is accepted and then left out.** `stdgates.inc` defines `id` as `U(0, 0, 0)`, and every
job with an identity in it failed with "the instruction u on qubits (n,) is not supported". That was
measured on `ibm_kingston` and `ibm_marrakesh`, and again on 2026-09-07 with the same message,
although IBM lists `id` among the native instructions of every backend and its OpenQASM 3 feature
table marks the builtin `U` as supported. The likely cause is the IBM importer expanding the
`stdgates.inc` definition before the target sees it, not the hardware refusing `U`. An identity does
nothing, so leaving it out gives a circuit that is mathematically the same, and that one runs.

The node still checks the qubits of an identity, so a bad index is an error, not a silent drop. The
output reports `gateCount`, the rows in the gate list, and `instructionCount`, the instruction lines
actually written, so a dropped identity shows up as the difference. In OpenQASM you supply
yourself, the node never removes an `id`, because it never rewrites your program. Submit warns about
it instead, in the same `warnings` list as the other checks, and still sends the job.

**Bad input fails at build time, not at IBM:** the wrong number of qubits or parameters, an index
outside the register, a multi-qubit gate given the same qubit twice, a value that is not a number,
a measure aimed past the classical register, a Number of Qubits below 1, a negative Number of
Classical Bits, a register size that is not a whole number, or one above 4096. The error names the
gate and what it expected.

<br>

---

## Primitives and options

Each program has its own Submit, because their inputs differ.

**Submit to Sampler** returns measurement counts. Set **Shots**.

**Submit to Estimator** returns expectation values.

- Set **Observables** to a Pauli string as long as the qubit count (`ZZ` for two qubits), or to an
  array of them.
- Pick a **Resilience Level**, and optionally a **Precision**. **Default Precision** applies to
  PUBs that set none, and **Seed Estimator** makes the sampling repeatable.
- **Resilience Options** opens the individual settings behind the level: measurement mitigation,
  ZNE with its noise factors, extrapolators and amplifier, PEC with its overhead cap and noise
  gain, and the layer noise learning that PEC and PEA rely on.
- PEC, PEA and gate twirling are refused on a circuit with fractional gates.

**Submit to Noise Learner** returns the noise itself, not a result. It measures the Pauli-Lindblad
error channels on the entangling layers your circuit uses, which is what error mitigation works
from underneath.

- It takes the same circuit, with options of its own. **Get Results** returns one entry in `pubs`
  per learned layer, with `type: "noiseLearner"`. IBM answers in one of two spellings. One carries
  the `qubits` the layer covers and its Pauli `generators`. The other, marked
  `encoding: "ibm-array"`, carries the qubit count as `numQubits` and the generators as
  `generatorsSparse`. llms-full.txt lists both, field by field.
- Set **Number of Classical Bits** to `0` on the circuit you send. The learner never measures your
  circuit, and IBM rejects one with a classical register as soon as it splits into more than one
  entangling layer. The node warns when a line of the circuit starts with `bit[n]`, written the
  way Circuit Build writes it, and at least two of its statements act on two or more qubits.
- **Max Layers to Learn**, **Number of Randomizations** and **Shots per Randomization** can each be
  left at zero to let IBM choose. Leave **Layer Pair Depths** empty instead, because `0` there is a
  real depth and is sent. **Twirling Strategy** always sends the selected value.
- Randomizations multiply shots, so this is the fastest way to spend a lot of quota. Pair it with
  **Max Cost**.

### Error suppression

The Sampler and the Estimator share the three switches that matter on hardware:
**Dynamical Decoupling**, **Gate Twirling** and **Measurement Twirling**.

Leave Gate Twirling off for a circuit with fractional gates, meaning a parametrized `rx` or `rzz`.
Qiskit writes those for a Heron processor only when the backend is loaded with
`use_fractional_gates=True`, or when you transpile against a bare basis list that holds them. IBM refuses the mix with "gate
twirling does not support fractional gates", code 1519. The same refusal meets a fractional gate
wherever IBM turns twirling on by itself: an Estimator at Resilience Level 2 or with PEC, and every
Noise Learner job, since the learner works by twirling. Both were measured on `ibm_marrakesh` on
2026-09-10.

Submit warns before the job goes out, and names the gates and what turned twirling on. PEA is not
checked, so do not pick the PEA amplifier for a circuit with `rx` or `rzz`. For those runs,
transpile without fractional gates: leave `use_fractional_gates` at its default, False, in
qiskit-ibm-runtime. The other two switches have no such limit.

### Finer settings

Collections next to the switches hold the finer settings. An entry is sent only when you add it.

| collection | settings | applies |
| :-- | :-- | :-- |
| **Dynamical Decoupling Options** | sequence type, slack distribution, scheduling method, skip reset qubits | wherever dynamical decoupling is on, from the switch or from an `enable` in Additional Options |
| **Twirling Options** | number of randomizations and shots per randomization, each a whole number or `auto`, and the strategy | wherever twirling is on, including where IBM turns it on, as Estimator Resilience Level 2 does |
| **Execution Options** | initializing qubits, the repetition delay and, for the Sampler, the measurement type | always, no switch needed |

The keys and the values each collection offers come from the IBM OpenAPI spec, and they are
unchanged in its version 0.57.2. An
Estimator job carrying all four collections at once, these three and Resilience Options, completed
on `ibm_fez` on 2026-09-07.

**Parameters** binds names to values for a parametrized circuit, as a JSON object, for example
`{"theta": 1.5708}`.

**Additional Options** is a JSON escape hatch merged into the primitive `options`, for example
`{"execution": {"rep_delay": 0.00025}}`.

- Only the top-level keys the IBM schema lists for the chosen program are accepted: six for the
  Sampler, nine for the Estimator, eight for the Noise Learner. An unknown key is refused before
  anything is sent, with a message that names it and the keys that would have worked.
- There is no `environment` key in the REST API. That is the bundle the Python client uses for
  `log_level`, `job_tags` and `private`, which are the **Log Level**, **Tags** and **Private**
  fields here.
- The dedicated fields win over the same keys in Additional Options, key by key. **Shots** travels
  with the circuit and overrides `default_shots`. A switch that is on sets its key to true over the
  JSON, and a switch that is off leaves the JSON value alone. Each collection entry overwrites the
  same key in the JSON and leaves the rest alone.

### Tags, privacy and calibration

All three Submit operations also take:

- **Tags**, comma separated and stored on the job. Use them as a filter in Job › Get Many and in
  both triggers.
- **Private**, which marks the job private. The IBM specification attaches a deletion rule to it: the inputs go once the
  job completes, and the results go once they have been read. So the shots of a private job reach
  exactly one Get Results, and a second one finds nothing.
- **Calibration ID**, sent as the job-level `calibration_id`, which names the calibration the job
  should run with. IBM accepts 1 to 100 characters, and the node refuses a longer value before
  submitting. Set or not, the job reports the calibration it actually used in the same field. Pass
  that value to Backend › Get Properties to see the device data behind a result.

### Max Cost

**Max Cost** caps how many seconds of runtime a job may use before IBM cancels it. IBM allows at
most 10800 (3 hours), and the node lowers anything larger to that.

Zero, the default, leaves the field out, and IBM then gives the job the plan maximum. On the Open
plan that is the whole allowance for the 28-day window, so zero is the worst case, not a neutral
one. Measured in August 2026, when that allowance was 600 seconds: a job submitted with Max Cost
at zero came back with `cost: 600`. Set a
real number, so one runaway job cannot spend everything.

For a ceiling across every job on the instance, use **Account › Set Cost Limit**, which writes it
through the IBM Cloud Resource Controller.

### QPY circuits

**Circuit Format** picks how the circuit is written. OpenQASM 3 is the default, and it is the text
form Circuit Build produces. QPY swaps that field for **QPY Circuit**, which keeps circuits
OpenQASM 3 cannot express.

The encoding is the one the IBM client uses, and it is easy to get wrong: the QPY bytes must be
**zlib compressed first and base64 encoded after**, because the service decompresses them on
arrival. In Python:

```python
qiskit.qpy.dump(circuit, buffer)
encoded = base64.b64encode(zlib.compress(buffer.getvalue()))
```

Base64 of the raw bytes is refused locally, with a message that names the missing step. IBM would
otherwise accept the job and fail it with reason code 1603, after trying to read the text as QASM.
Since November 2026 IBM also refuses QPY older than version 13, which Qiskit 1.3 introduced, so
write it with Qiskit 1.3 or later.

Either way the circuit must be ISA for the chosen backend, and either way the node checks it
locally before it spends a submission. Two things differ for QPY, both measured on 2026-09-10:

- The circuit keeps every qubit of the device it was transpiled for, 156 on a Heron. Estimator
  observables must be laid out to that width with `apply_layout`, or the job fails with code 1501.
- The submit checks read OpenQASM 3 text only, so a QPY circuit draws no warning, and the IBM
  refusal is the first signal. That is what happened to a QPY circuit with `rx` sent to the Noise
  Learner: code 1519.

<br>

---

## Finding jobs again

**Job › Get Many** returns recent jobs, newest first, up to **Limit** (IBM allows at most 200 per
call). Turn on **Return All** to get every job the filters match. The node then reads 200 at a time,
from the Offset filter when one is set, merges the pages into one `jobs` array, and stops after 50
pages (10,000 jobs), adding `truncated: true` when more remain. Either way it takes a **Filters**
collection:

| filter | what it narrows to |
| :-- | :-- |
| **Backend** | Jobs that ran on one device |
| **Program** | Sampler, Estimator or Noise Learner jobs |
| **Tags** | Jobs carrying every tag you list, comma separated, up to the 8 the API accepts |
| **Session ID** | Jobs that ran inside one session or batch |
| **Status** | All, only finished, or only queued and running |
| **Created After** / **Created Before** | A time window |
| **Sort** / **Offset** | The order, and how many jobs to skip. With Return All on, the offset is where the walk starts |
| **Include Circuit Params** | Brings the submitted circuit of each job back into the response. It is left out by default to keep listings small |

Tags are the practical way to find your own work on a shared instance: set them on Submit, then
filter on them here and in both triggers. **Job › Get Many Tags** shows which tags exist, narrowed
by a search term of 3 to 100 characters, so you do not have to guess a name you set weeks ago. IBM
offers no way to list every tag, so the term is required. A shorter one is refused locally, instead
of by a bare 400 from the API.

**Log Level** on any Submit raises how much IBM records for that job, and **Get Logs** reads it back
afterwards. Leave it on Default unless you are chasing a failure.

**Workload › Get Many** answers what Job › Get Many cannot: it lists jobs, sessions and batches
together, with a free-text **Search** over IDs and tags and a **Mode** filter to keep one kind.

- It pages by cursor, not by offset. IBM returns the next and previous pages as links, so each
  response also carries `nextCursor` and `previousCursor`, the token taken from each link. Feed them
  back into **Next Cursor** or **Previous Cursor**. They are `null` on the last and first page.
- IBM caps it at 50 per call, not the 200 that Job › Get Many allows, so **Return All** is here too.
  It follows the next link 50 workloads at a time, merges the pages into one `workloads` array, and
  stops after 20 pages (1,000 workloads). Then it adds `truncated: true` and leaves `nextCursor` on
  the page where it stopped, so you can carry on from there.

<br>

---

## Watching the quota

**Account › Get Usage** is the quick check. It reports resource units, `usage_consumed_ru` against
`usage_limit_ru`. For reports, the analytics operations break the same spend down:

- **Get Usage Analytics** for totals.
- **Get Usage Analytics Grouped**, whose **Group By** field takes backend, instance, plan, user or
  subscription.
- **Get Usage Analytics Grouped by Date** for a time series.

All three take the same Filters collection: backends, instances, plans, users, subscriptions, a
date window, and a Simulators switch that IBM still accepts although it retired its cloud
simulators in May 2024. **Get Usage Analytics Filters** lists the values your account may filter
on. None of them uses QPU time, so a Schedule Trigger with Get Usage Analytics Grouped makes a cheap
monthly spend report.

The analytics give each usage figure in milliseconds, as the IBM specification states on each
field, with an `_ru` twin beside it. Compare the `_ru` twins with `usage_consumed_ru` from Get Usage
and `usage.value` from Get Metrics, and do not convert resource units to time, as IBM advises. The
millisecond usage fields are deprecated, like the seconds fields of Get Usage. The queue-time
figures have no `_ru` twin and stay in milliseconds.

### Cost limit

The spending ceiling of a whole instance lives in the IBM Cloud Resource Controller, which is where
the IBM spec now sends anyone who used the deprecated configuration endpoint.
**Account › Get Configuration** still reads that old endpoint. **Account › Set Cost Limit** writes
the limit through the Resource Controller:

- **Cost Limit (RU)** caps the resource units the instance may spend. **Clear Limit** removes the
  cap instead.
- The response carries `instanceLimitRu`, read back from IBM.
- A value the node cannot read as a number above zero fails before the request, so a typo never
  clears the cap by accident.
- It targets the instance in the credential, unless **Instance CRN** names another one.

That is node version 3. IBM moved usage to RUs in November 2026, deprecated the seconds field and
says not to convert between the two. Workflows saved on versions 1 and 2 keep
**Cost Limit (Seconds)** and `instanceLimitSeconds` for as long as IBM accepts seconds.

The seconds version ran against a live Open plan account on 2026-09-10. A write raised the limit
from 600 to 2000 seconds and read back 2000, Clear Limit read back 600, the plan default, IBM
refused a foreign CRN, and the node refused a malformed one. [TESTING.md](TESTING.md) records each
step. Version 3 ran live on 2026-12-19. Writes of 20 and 12.5 RU read back exactly, with the seconds
field kept in step at 1200 and 750. Clear Limit then removed the limit of the instance altogether,
so it read back null instead of the plan default. To return to the plan default, write it: 10 RU on
the Open plan. Which IBM Cloud platform role the write requires has not been verified. The IBM cost guide says only administrators and owners can edit an instance, so
with a key from another role, read the value back after the first write.

**Account › Get Many Instances** lists the IBM Quantum instances the API key can see, optionally
filtered by **Plan**. Each comes with its cost limit, allocation and allowed backends under
`extensions`. With **Return All** off you get one IBM page, unchanged, of up to **Limit** instances
(50 by default, 100 at most). With it on, the node follows up to 20 pages of 100 and returns them
merged, with `truncated: true` when more remain.

**Account › Get Account Configuration** is the view across the whole account: one entry per plan the
account holds, each with its usage limit and allocation, what is not yet allocated to instances, the
backends the plan may use, the session caps (`max_ttl`, `active_ttl`, `interactive_ttl`), the
contract window and the Qiskit Functions it grants. Read the limits from the `_ru` fields where the
plan has them. The `_seconds` fields beside them are deprecated.

- The IBM endpoint wants an account id that no other call returns, so the node reads it from the
  credential: your instance CRN carries it as the `a/<account id>` field.
- A CRN without that field fails locally, with a message that names the credential, before it
  reaches IBM.
- **Plan ID** narrows the answer to one plan, by the Global Catalog id that Get Instance reports as
  `plan_id`. Leave it empty for all of them.

<br>

---

## Reading results

**Bit order.** Sampler counts follow the classical register: `c[0]` is the rightmost bit of each
bitstring, the usual Qiskit convention. Samples arrive as hex and are decoded with BigInt, so
registers wider than 53 bits keep every bit instead of merging distinct outcomes. A sample the
parser cannot read is dropped, not folded into a neighboring outcome, and the pub then carries
`unparsedSamples`, so the gap between `counts` and `shots` is visible.

**Register Name.** Get Results finds the classical register on its own. **Register Name** overrides
that, for the rare circuit that declares more than one register when you want the counts of a
specific one.

A name that no pub in the result carries does not fail the item. By the time the name is checked,
the result has been downloaded, and IBM hands over the results of a private job only once, so
failing would destroy the run. The item comes back with `registerError` instead, naming the
registers that are there.

- Only the Sampler encoding and the serialized Qiskit encoding check the name. Executor and Noise
  Learner results ignore Register Name.
- A plain result with no classical register at all, such as an Estimator result from a job
  submitted here, ignores the name too.
- The serialized Qiskit encoding compares against the PUB field names, so an Estimator result
  submitted from elsewhere reports against `evs` and `stds`.
- `registerError` appears only when the result has names to list.

Every pub that read another register than the one asked for carries `registerFallback: true` and
`requestedRegister`, so the counts of another register never come back under the name you asked
for. Where a mistyped name must stop the workflow, branch on `registerError`, remembering that only
a result with names to list carries it.

**Jobs submitted from Qiskit.** IBM picks the result encoding from the submitted parameters.
`qiskit-ibm-runtime` sets `support_qiskit`, and the result body is then a serialized Qiskit object
graph whose measurement arrays are compressed. Get Results reads it, marks those entries
`encoding: "qiskit-serialized"`, and passes the arrays through as `samplesEncoded` or
`fieldsEncoded` instead of `counts`, because inflating them needs a library community nodes may not
import. Decode them with Qiskit, or read `raw`.

<br>

---

## Transpilation

This is the most common reason a job on real hardware fails, so it is worth understanding.

### Why it is needed

A textbook circuit uses high-level gates like `h` and `cx`. A real chip does not run those. Each
backend runs a small set of **native gates** over a fixed layout of qubits. A Heron processor such
as `ibm_fez` runs `cz`, `id`, `rz`, `sx` and `x`, the fractional `rx` and `rzz`, plus measure,
reset, delay and barrier.
Translating a circuit into that gate set and that layout is **transpilation**, and the result is an
**ISA** (Instruction Set Architecture) circuit.

The Qiskit Runtime REST API **does not transpile**. It expects an ISA circuit, and it does not refuse
anything else when you submit. It accepts the job, queues it and only then fails it, and the failed
job still spends quota. Submit a raw circuit to real hardware and the job fails with
`reason_code: 1517`:

```
The instruction h on qubits (0,) is not supported by the target system.
Transpile your circuits for the target before submitting a primitive query.
```

That is not a bug in the node. The node builds, submits and reads the job correctly. The hardware
refuses a circuit that is not ISA.

### Building an ISA circuit directly in the node

Transpiling is the general answer, but a small circuit can skip it: build it straight from the
native gates with Circuit › Build. The palette covers every gate in the Heron basis except `xslow`,
far more than the Bell state below needs, and needs no outside tools.

Two identities do most of the work:

```
H            = rz(pi/2) . sx . rz(pi/2)            (up to a global phase)
CNOT(c -> t) = H(t) . cz(c, t) . H(t)
```

A Bell state built that way, with 12 gate entries and no Qiskit anywhere, runs as it is. Copy this
table row by row into the Gates field:

| gate | qubits | parameters |
| :-- | :-- | :-- |
| RZ | `0` | `1.5707963267948966` |
| SX | `0` | |
| RZ | `0` | `1.5707963267948966` |
| RZ | `1` | `1.5707963267948966` |
| SX | `1` | |
| RZ | `1` | `1.5707963267948966` |
| CZ | `0,1` | |
| RZ | `1` | `1.5707963267948966` |
| SX | `1` | |
| RZ | `1` | `1.5707963267948966` |
| Measure | `0` | Classical Bit `0` |
| Measure | `1` | Classical Bit `1` |

Set **Number of Qubits** and **Number of Classical Bits** to `2`. Gate for gate, the circuit the node
writes is what Qiskit writes for a transpiled Bell state, and every gate in it is marked
**runs as-is** in the palette. Measured on `ibm_fez` over 2048 shots: 48.7% `00` and 46.2% `11`,
with 5.0% leaking into `01` and `10` from readout error. That is the correlation an entangled pair
should show.

**Virtual and physical qubits.** The palette declares a virtual register (`qubit[2] q;`) and
addresses `q[0]`. The Qiskit exporter writes physical qubits (`$0`) and declares nothing. The IBM
[OpenQASM 3 feature table](https://quantum.cloud.ibm.com/docs/en/qiskit/qasm-feature-table) says
that only circuits written in terms of hardware qubits such as `$0` are valid for execution on
hardware, and that custom `gate` definitions are not valid for hardware verbatim. In practice the
virtual form runs today: every measurement in this README used it, and IBM places `q[i]` on
physical qubit `i` unchanged. The coupling failure below shows that, when it names qubits `(0, 5)`
for `cz q[0], q[5]`. The `$n` form is the one IBM promises. If a palette circuit that is in the
basis and on coupled qubits ever fails with `1517`, rewrite it with `$n` and no register
declaration first. The submit warnings read both forms.

**Coupled qubits.** Using the right gates is only half of it: a two-qubit gate also has to land on a
pair the chip physically connects. `cz q[0], q[1]` runs on `ibm_fez`, and `cz q[0], q[5]` does not.
IBM accepts that job, queues it, and only then fails it with
`code 1517, the instruction cz on qubits (0, 5) is not supported by the target system`.

The node reads the coupling map of the backend at submit time and warns first, naming the pair and
what the qubit does connect to. It is a warning, not a block.

- It names at most twenty pairs. A circuit that was never transpiled can land on thousands of them,
  so past the twentieth, one closing sentence counts the rest and tells you to transpile.
- It reads both spellings, the virtual `q[0]` the palette writes and the physical `$0` Qiskit writes
  for a transpiled circuit.
- A second quantum register is numbered after the ones declared before it, the way the IBM importer
  lays them out. `qubit[2] a;`, `qubit [2] a;` and the legacy `qreg a[2];` all count toward that
  offset, while a size that is not a plain number, `qubit[N] a;`, counts as nothing.
- The same call that fetches the map also returns the `basis_gates` and `supported_instructions` of
  the backend. So it is made once for every OpenQASM 3 submit, and the ISA warning names the basis
  of the backend you picked, not a fixed list: a Nighthawk device is judged by
  `cz, id, rz, sx, x`, a Heron device by its own list.

**Why `sx` and not `rx`.** The recipe above uses `sx` on purpose. Both give a valid Hadamard on
Heron, but `rx(pi/2)` is a *fractional* gate. Fractional gates cannot run with gate twirling, which
Gate Twirling and Estimator Resilience Level 2 turn on, with PEC, or with ZNE that uses the PEA
amplifier. Gate-folding ZNE and measurement twirling are fine.

The newer IBM **Nighthawk** r1 processors (`ibm_miami` in us-east and `ibm_berlin` in eu-de, on
Premium and Flex) run `cz`, `id`, `rz`, `sx` and `x`, with no fractional `rx` at all. The
Nighthawk r2 devices, `ibm_phoenix` since September 2026 and `ibm_chicago` since November 2026,
on Premium, Flex and Pay-As-You-Go, list `cz`, `id`, `rz`, `sx`, `x` and `xslow`, again with no
fractional gates. Check the basis with Backend › Get Configuration before you build for a device. The `sx` form above runs unchanged on both
fleets and works with every mitigation option. When a circuit does need fractional gates, set
**Processor Family** to `Heron` on Get Least Busy, so it never lands on a Nighthawk device.

**Safe gates.** These run as they are: **X, SX, RX, RZ, RZZ, CZ, Delay, Reset, Barrier, Measure**.

- `sx` joined the palette after it was verified on `ibm_fez`. `stdgates.inc` defines it, so the node
  writes the bare `sx q[n];` that Qiskit itself writes for a transpiled circuit, and IBM runs it. Two
  in a row read 249 of 256 shots as 1, which is `X`, and a single one reads a 47/53 split, which is
  the superposition.
- `rzz` needs a definition. `stdgates.inc` does not define it, so a bare `rzz(0.5) q[0], q[1];`
  comes back Failed with `gate 'rzz' is not defined`, measured on `ibm_fez`. Do not match on the
  reason code: that same program was rejected as 1506 at 04:37 UTC and as 1603 at 17:29 UTC on the
  same day and the same device, so only the message is dependable.
- The same call with a `gate rzz` definition block in front of it completed on `ibm_fez` and
  returned 64 of 64 shots on `00`, the correct reading for a diagonal phase gate on the ground
  state. That run used the operand names `a, b`, as
  `gate rzz(p0) a, b { cx a, b; rz(p0) b; cx a, b; }`.
- The palette now writes the same definition once, right after the include line, whenever a circuit
  uses `rzz`, in the spelling Qiskit 2.5.2 exports:
  `gate rzz(p0) _gate_q_0, _gate_q_1 { cx _gate_q_0, _gate_q_1; rz(p0) _gate_q_1; cx _gate_q_0, _gate_q_1; }`.
  The operand names are local to the block, so the two are the same definition.
- `rzz` is fractional like `rx`. Heron accepts angles up to pi/2. The IBM guide to fractional
  gates writes the range as 0 < theta <= pi/2, while qiskit-ibm-runtime and the IBM error message
  use [0, pi/2], and the node lets 0 through. Nighthawk does not offer `rzz`, and it cannot run
  with gate twirling, PEC or PEA. In OpenQASM you supply yourself, the node still warns about the bare form and stays quiet
  about the defined one.

The rest of the palette needs a transpiler pass first, because no IBM device lists it in its
basis. `h`, `y`, `z`, `s`, `sdg`, `t`, `tdg`, `p`, `ry` and `u` are one-qubit gates the devices do
not run, and `cx`, `swap`, `crx`, `cry`, `crz` and `ccx` are multi-qubit gates the chip does not
run directly. Identity is the special
case explained under [Supported gates](#supported-gates): it is accepted but written as nothing.

### How to transpile, free, on any plan

Transpile locally with Qiskit, then give the ISA string to the node. You do not need live
credentials: a fake backend carries the real layout and native gate set. Current Qiskit (2.5 and
later) needs Python with NumPy 2.0 or newer.

```python
from qiskit import QuantumCircuit, qasm3
from qiskit.transpiler.preset_passmanagers import generate_preset_pass_manager
from qiskit_ibm_runtime.fake_provider import FakeFez  # mirrors ibm_fez

backend = FakeFez()

qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure(0, 0)
qc.measure(1, 1)

isa = generate_preset_pass_manager(optimization_level=1, backend=backend).run(qc)
print(qasm3.dumps(isa))  # paste this into the node
```

Transpile against the backend object, as above, not against a bare `basis_gates` list with the
coupling map. The list carries no angle range, so Qiskit folds `rzz` angles freely and writes calls
such as `rzz(-pi/2)`. IBM refuses those after queueing, with code 1517 and "supported only for
angles in the range [0, pi/2]", measured on `ibm_marrakesh` on 2026-09-10 with a Grover circuit and
a QFT. Submit warns about such a call before the job goes out. For a real run, swap the fake backend
for the live one, so the layout matches the exact device:
`QiskitRuntimeService(channel="ibm_quantum_platform", token=..., instance=...).backend("ibm_fez")`.

A Bell circuit transpiled for `ibm_fez` comes out in native gates only:

```
OPENQASM 3.0;
include "stdgates.inc";
bit[2] c;
rz(pi/2) $0;
sx $0;
rz(pi/2) $0;
rz(pi/2) $1;
sx $1;
rz(pi/2) $1;
cz $0, $1;
rz(pi/2) $1;
sx $1;
rz(pi/2) $1;
c[0] = measure $0;
c[1] = measure $1;
```

### Running it in the node

1. Put the ISA string into **Circuit › Import OpenQASM 3**, or paste it into the
   **OpenQASM 3 Circuit** field of a Submit operation. That field also takes a list: an expression
   that returns an array of circuits submits all of them as one job, up to 100 circuits, and an
   empty list is refused. That matters, because a job costs about two QPU seconds before it runs a
   single gate.
2. Pin **Backend** to the exact device you transpiled for, not to Get Least Busy. An ISA circuit is
   specific to one layout, and another device may reject it. The node also checks the pairs in a
   transpiled circuit against the coupling map of the backend, so the pairs another device does not
   connect are warned about before the job is queued, the first twenty by name and the rest as a
   count.
3. Submit to the Sampler or the Estimator as usual.

### AI transpiler passes

IBM used to offer transpilation as a remote REST API. That is gone: its guide now answers 410, and
the host it lived at no longer resolves. The successor,
[AI-powered transpiler passes](https://quantum.cloud.ibm.com/docs/en/qiskit/ai-transpiler-passes),
ships in the `qiskit-ibm-transpiler` package and, in the words of IBM, runs "on your local
environment". It is in beta. With no service left to call, transpiling is a local step on every
plan, which is what the recipe above already does.

### Simulators

There are none. IBM retired its cloud simulators on 15 May 2024, so every device the backends list
returns is real hardware, and the API marks the `is_simulator` field as deprecated and due for
removal. **Include Simulators** on Get Least Busy stays so that saved workflows keep loading, but it
has nothing left to include. Every job runs on a QPU and needs the ISA circuit described above. To
try a circuit without spending quota, simulate it locally with Qiskit first. The node itself has no
simulator.

<br>

---

## Use it as an AI Agent tool

The action node sets `usableAsTool`, so it can be attached to an n8n **AI Agent** as a tool, and the
model then calls its operations directly. It fits best where the agent asks a question and gets a
structured answer:

- *"Which QPU has the shortest queue right now?"* &rarr; Backend, Get Least Busy
- *"Which Heron device will start my job soonest?"* &rarr; Backend, Get Least Busy with **Rank By**
  on an estimated wait and **Processor Family** `Heron`
- *"How much runtime is left on my instance?"* &rarr; Account, Get Usage
- *"Which backends and session limits does my plan allow?"* &rarr; Account, Get Account Configuration
- *"Did job d1abc finish?"* &rarr; Job, Get Status, with **Include Circuit Params** off so the
  answer is the state, not the circuit

A model can submit jobs too, but it has to supply a circuit the backend accepts. On real hardware
that means a transpiled ISA circuit, so hand it a prepared circuit instead of asking it to write
one. See [Transpilation](#transpilation).

What a model reads depends on how it reaches the node. An AI Agent reads the action text of the
operation, because with the n8n default, **Set Automatically**, the tool description is built per
operation. The n8n MCP server gives a model the node description, the description of each
operation and the definition of each parameter instead. That is why the three Submit actions and the circuit fields all say that the
circuit must already be transpiled.

The two triggers carry no `usableAsTool`. A polling trigger has nothing for an agent to call, and
the n8n verification rules forbid `usableAsTool: true` on a trigger, so attach the action node.

On n8n 1.85.0 or newer, nothing has to be turned on for tool use. From February 2025 until that
release, self-hosted n8n needed `N8N_COMMUNITY_PACKAGES_ALLOW_TOOL_USAGE` set to true before any
community node could be an agent tool. 1.85.0 removed the variable and allowed tool use for every
community node.

<p align="center">
  <img src="./readme-assets/04-ai-tool.png" alt="The IBM Quantum Tool attached to an OpenAI node, both showing a successful run" width="720">
</p>
<p align="center"><sub>The tool attached to a model node. Search finds it as <b>IBM Quantum (Unofficial) Tool</b>. The green ticks are a real run, where the model called Account › Get Instance and answered from the result.</sub></p>

<br>

---

## Docs for AI assistants

The repository follows the [llms.txt](https://llmstxt.org) convention. [`llms.txt`](./llms.txt) is
the index. [`llms-full.txt`](./llms-full.txt) is the complete reference for machines: every
operation, every parameter under its internal name, output shapes, error codes, a workflow you can
import and the hardware pitfalls. Give either file to an assistant before you ask it to build a
workflow with this node, and it will stop guessing parameter names.

Both files ship inside the npm package as well as in the repository, so an assistant can read them
from a checkout, from the installed package, or by URL:

```
https://raw.githubusercontent.com/TuguiDragos/n8n-nodes-ibm-quantum/main/llms.txt
https://raw.githubusercontent.com/TuguiDragos/n8n-nodes-ibm-quantum/main/llms-full.txt
```

n8n does not hand these files to a model. The **Docs** link on the node opens this README, because
each node class sets `documentationUrl`, and the n8n MCP server passes on no documentation URL
either: it gives a model the node description, the description of each operation and the
parameter definitions. So paste one of the
URLs above into your assistant yourself.

[AGENTS.md](AGENTS.md) is the guide for agents that change the code instead of using it.

<br>

---

## Troubleshooting

| symptom | cause and fix |
| :-- | :-- |
| **401 or IAM token errors on every call** | The API key is wrong, revoked or expired. Create a new one in IBM Cloud and update the credential. |
| **404 on every call to the instance** | The Region does not match the region of your instance CRN. US East and EU (Germany) are separate hosts. IBM answers `code 1279` and names your CRN: *"Instance crn:... not found"*. The key itself is fine, which is why the error is about the instance and not about authentication. Verified by calling the EU host with a US East CRN. |
| **Get Results returns `timedOut: true` and no counts** | The job was still queued or running when Max Wait ran out. This is not an error, and the job keeps running on IBM. Read it later with Get Results, raise Max Wait, or submit and use the trigger instead of waiting. |
| **Job fails with `reason_code: 1517`** | The circuit was not transpiled to the native gates of the backend. See [Transpilation](#transpilation). |
| **Estimator job fails with code 1501** | The observables do not match the qubit count of the circuit. The node checks only their letters, so the job is queued and then fails. For a transpiled circuit, lay the observables out with `apply_layout`. A circuit that is not ISA is not refused at submit either: it is accepted and fails later with 1517, as in the row above. |
| **"is not a YYYY-MM-DD date"** | The API Version field of the credential holds something that is not a real date. Set it back to `2026-04-15`. Account › Get API Versions lists what IBM serves today. |
| **Submissions failing in bursts** | IBM limits job submission to five per minute per user. Space them out, or run them inside a session. |
| **Job fails with another `reason_code`** | The IBM [error registry](https://quantum.cloud.ibm.com/docs/en/errors) defines every code. These are the ones the scenarios of this node produce: `1506` "QASM parsing failed" and `1603` "Error loading QASM circuit with the standard Qiskit loaders", where the same bad program draws either, so match on the message; `1519` fractional gates combined with Gate Twirling, PEC or PEA; `1520` "Circuits or PUBs exceed one or more system limits", so split the job; `1521` "Incompatible circuits and/or options specified"; `1522` a dynamic circuit sent to the Estimator, which only the Sampler runs; `5302` "maximum payload exceeded", so use fewer shots or fewer circuits per job; `1352` a Dedicated session on the Open plan; `1501` observables that do not match the qubit count of the transpiled circuit, so lay them out with `apply_layout`; `1217` "Session has been closed", a job still queued in a session when Close ran, since Close cancels queued work instead of draining it. |
| **Get Many Instances or Set Cost Limit answers 403** | The key is valid for the Qiskit Runtime instance but has no IBM Cloud platform role on it: the Resource Controller checks platform roles, while the Qiskit Runtime API checks service access. Grant one on the instance in IBM Cloud IAM. Which role the write requires has not been verified, and the IBM cost guide says only administrators and owners can edit an instance. The Qiskit Runtime operations are not affected either way. Not yet measured from this project. |

Errors from IBM are unwrapped before they reach you. IBM returns
`{ errors: [{ code, message, solution }] }`, which the default n8n error handling never reads, so
you would see a generic "Bad request". The node pulls out the real message, and the solution IBM
suggests becomes the error description.

<br>

---

## Development

```bash
npm install --ignore-scripts  # skips the native isolated-vm build, which nothing here needs
npm run lint     # ESLint, the n8n rulesets plus recommended rules for tests and scripts
npx --no -- n8n-node lint  # the same config through the official n8n CLI, as verification runs it
npm run format:check   # Prettier, gated in CI because ESLint does not enforce it
npm run build    # compile TypeScript, then copy icons and codex files into dist
npm test         # Vitest, the full unit suite
npm run test:coverage  # the same suite against the coverage gate
npm run scan     # the official n8n community package scanner
```

CI runs lint, the lint of the n8n CLI, formatting, build and coverage on three Node versions:

- Node 26 LTS, which n8n has required since 3.6.
- Node 24, which n8n 2.36 up to 3.5 require.
- Node 22, which n8n 2.35 and older still run on, and which `engines.node` (`>=22`) still admits.

Coverage is a gate, not a report: the thresholds are 100 for statements, branches, functions and
lines, so an untested line in the covered modules fails the build. `descriptions.ts` and the
`*.node.ts` wrappers are left out of coverage. `isolated-vm`, a native development dependency that
`n8n-workflow` pulls in, is not needed to lint, build or test, which is why install scripts are
skipped. The build runs `scripts/copy-assets.mjs` after `tsc`, because TypeScript compiles neither
the icons nor the codex `.node.json` files.

The scan also runs on its own schedule. The n8n verification ruleset changes independently of this
repository, and has already broken a release that was compliant when it shipped, so `scan.yml` runs
the official scanner every month and on demand. `npm run scan` pipes the scanner into
`scripts/scan-verdict.mjs`, which fails on anything that is not a pass. Releases of the scanner before
1.2.0 exited 0 even on a failed scan, and a pipe keeps only the exit code of its last command, so
the verdict is what counts. The scheduled job runs that same command, so a failed scan turns the run
red, and the lint warnings the scanner prints, which never fail a scan, show up as an annotation.

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md) for the full
workflow, [AGENTS.md](AGENTS.md) if you point an AI coding agent at this repository,
[SECURITY.md](SECURITY.md) to report a vulnerability, and [CHANGELOG.md](CHANGELOG.md) for the
release history.

<br>

---

## Notes on the live API

IBM renamed the service **IBM Quantum Compute Service** in July 2026. The endpoints, headers and
payloads did not change, so the rename only changes what the documentation calls it.

How the node talks to the API:

- Request and response shapes follow the published Qiskit Runtime REST API reference. The job body
  sends the primitive as `program_id` and `version` 2 in `params`, with `resilience_level` at the
  params level for the Estimator. The circuit goes inside a PUB for the Sampler and the Estimator,
  and as an entry of `params.circuits` for the Noise Learner.
- Sampler results are read from `results[i].data[register].samples`, as hex strings.
- Get Least Busy asks the backends list for `fields=wait_time_seconds`, so one call returns the
  status, qubit count, queue length and processor family of each device, and the wait IBM estimates
  for it (average, median and 95th percentile, in seconds).
- Array query parameters are sent as repeated keys (`tags=a&tags=b`), the form the API reads. IBM
  ignores the default bracket form, which would make a tag filter quietly return everything.
- Every request the node itself sends has a 30 second timeout, so a hung connection cannot stall an
  execution. The credential Test button and the IAM token exchange run through the n8n helpers and
  keep their defaults.
- Get Many Instances and Set Cost Limit are the only operations that leave the Qiskit Runtime hosts.
  They call the IBM Cloud Resource Controller at `resource-controller.cloud.ibm.com` with the same
  token. [SECURITY.md](SECURITY.md) lists all four hosts.

Limits IBM sets, worth knowing before a busy workflow meets them:

| limit | value |
| :-- | :-- |
| Job submissions | five per minute per user |
| QPU time per job | 3 hours |
| Executions per Sampler job | ten million |
| Gates per circuit | 30 million `rz`, 20 million `sx` and five million two-qubit gates, within 26.8 million control-system instructions per qubit |
| Payload size | no figure in bytes. An oversized job is refused with `code 5302`, "maximum payload exceeded". IBM suggests fewer shots per job, under 10000, and stitching the results together afterwards |
| Job data retention | 3 years |

### Node versions

New nodes get version 3. A workflow saved on an older version keeps it and keeps working unchanged.

| version | session mode parameter | cost limit |
| :-- | :-- | :-- |
| 3, the default | `sessionMode` | **Cost Limit (RU)**, `instanceLimitRu`, sent as `instance_limit_ru` and read back as `instanceLimitRu` |
| 2 | `sessionMode` | **Cost Limit (Seconds)**, `instanceLimit`, sent as `instance_limit_seconds` and read back as `instanceLimitSeconds` |
| 1 | `mode` | the same as version 2 |

Version 2 renamed the session mode parameter from `mode` to `sessionMode`. Observed live on 0.4.1:
the n8n MCP server left a parameter named `mode` out of the type definition it gives AI workflow
builders, so on version 1 an agent could not choose between a batch and a dedicated session. The
likely cause is that `@n8n/workflow-sdk` treats `resource`, `operation` and `mode` as discriminator
fields. Whether that applies to every community node was not traced, so treat the rename as a
measured fix, not a documented n8n rule. The test suite covers both parameters.

<br>

---

## Watch it run

A full walkthrough: creating the credential, wiring the nodes and running a circuit end to end.

**[Setting up and running the IBM Quantum node](https://youtu.be/6ppR6uCt1_o)**

<br>

---

## Articles

- [My IBM Quantum node for n8n is now live](https://tuguidragos.com/ibm-quantum-node-for-n8n/). The
  launch, the n8n verification, and what the three nodes do.
- [Running Quantum Circuits on Real IBM Hardware from n8n](https://tuguidragos.com/quantum-circuits-ibm-hardware-n8n/).
  A Bell state from start to finish on a real QPU (ibm_kingston), including the transpilation step
  that trips up most first attempts.
- [Six defects in a verified n8n node for IBM Quantum](https://tuguidragos.com/six-defects-verified-n8n-node-ibm-quantum/).
  What 121 seconds of real QPU time found that green tests and 98 percent coverage could not,
  including the identity gate that fails every job although it is listed as native, and why a
  failed circuit still costs you quota.
- [One circuit, two IBM Quantum error codes: 1506 and 1603](https://tuguidragos.com/ibm-quantum-error-code-1506-1603/).
  The same rejected program, submitted twenty times in a row, came back eleven times as one code
  and nine times as the other. The job metrics say why: one code comes from validation in half a
  second, the other from execution two seconds later, and only one of them names the gate that
  caused it.

<br>

---

## License

<p><a href="LICENSE">MIT</a> &nbsp;&#183;&nbsp; <a href="mailto:contact@tuguidragos.com">contact@tuguidragos.com</a></p>

<br>

---

<p align="center">Built with 🖤 by <a href="https://tuguidragos.com">Țugui Dragoș</a></p>
