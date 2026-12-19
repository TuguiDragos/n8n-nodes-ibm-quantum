# Working on this repository

This file is for AI coding agents that change the code. To learn what the node does and how to use
it, read `llms-full.txt`: it documents every operation, parameter and output shape.

## What this is

A verified n8n community node for the IBM Quantum Platform. It wraps the Qiskit Runtime REST API,
which IBM renamed IBM Quantum Compute Service in July 2026 without changing the endpoints. For
Account > Get Many Instances and Account > Set Cost Limit it also calls the IBM Cloud Resource
Controller.

- Three node classes and one credential.
- TypeScript, zero runtime dependencies.
- Node.js 26 LTS: n8n 3.6 and later require it, n8n 2.36 up to 3.5 require Node.js 24, and Node.js
  22 is enough only for n8n 2.35 and older. `engines.node` stays `>=22`, so CI tests all three.

## Layout

| path | what lives there |
| :-- | :-- |
| `nodes/IbmQuantum/IbmQuantum.node.ts` | action node: description, hints, and the resource dispatcher |
| `nodes/IbmQuantum/descriptions.ts` | every parameter of the action node, as a flat `INodeProperties[]`. The triggers declare their own |
| `nodes/IbmQuantum/operations.ts` | one handler per resource (two for Circuit), the shared input guards, circuit and submit validation and warnings, and the job status helpers the triggers use |
| `nodes/IbmQuantum/transport.ts` | request helpers for the two Qiskit Runtime hosts and the Resource Controller, the API version guard, and the unwrapping of IBM errors |
| `nodes/IbmQuantum/qasm3.ts` | gate palette, validation and OpenQASM 3 rendering |
| `nodes/IbmQuantum/results.ts` | result parsing for every encoding Get Results reads: sampler, estimator, noise learner, executor and serialized Qiskit |
| `nodes/IbmQuantum/triggerPoll.ts` | shared polling loop for both triggers |
| `nodes/IbmQuantum/loadOptions.ts` | the backend dropdown and its labels |
| `credentials/IbmQuantumApi.credentials.ts` | IAM token exchange and the connection test |
| `*.node.json` | codex metadata: picker category, search aliases, docs links |
| `scripts/qa-run.mjs` | the live harness: runs every read operation, the lifecycles and both triggers against a real n8n and a real account. Run by hand, not shipped |

## Rules that are not obvious

### Input and validation

- **Never weaken a local validation.** Circuit checks run before the request on purpose: IBM accepts
  a malformed job, queues it and fails it only later, and some of those failures are still charged
  about two QPU seconds. Every guard in `requireSupportedCircuit` exists because a real job was
  accepted and then failed on the IBM side.

- **A scan over circuit text must not let a whitespace run cross a line start.** `\s` matches the
  line terminator that started the next line, so `^\s*` under /m gives every line in the text one
  more place to scan the rest of it from. A circuit of blank lines then costs a square, and that
  blocks the one thread the whole n8n process runs on. Use `[^\S\n\r\u2028\u2029]*`, the class
  `OPENQASM3_HEADER` uses, which still matches every other character `\s` does. This shape has
  shipped twice and been found twice.

- **A membership test inside a loop over user input goes through a Set.** The comma-separated
  fields have no length bound, so an `includes` per entry scans everything read so far and costs a
  square on that same thread. 40,000 Circuit Parameters spent a second in `parseParameterNames`
  before its duplicate check moved to a Set. A scan of a bounded list is fine, which is why the
  trigger still filters against its 500 seen job ids.

- **A bound on the size of a value must not copy the value to measure it.** `[...value]` builds one
  array element per code point, so the guard against a runaway expression allocated several times
  what it was about to refuse: 256 MB to reject a 32 MB Job ID, 1 GB to count 64 MB of unpaired
  surrogates. `characterLength` walks code units instead, which allocates nothing and was faster on
  every shape measured. Where a message needs only a prefix of a value with no bound, slice first
  and spread the slice.

- **UI `minValue` and `maxValue` are hints only.** An expression can put a string, a float, a
  negative, or something that is not a number at all (null, a boolean, an array, an object) into
  any numeric parameter. Coerce it with `clampCount` or `clampSeconds`, or refuse it with
  `requireBoundedNumber` or `requireBoundedNumberOrAuto`, before use. Never let `asTrimmedString`
  make that decision: it flattens every unreadable value to `''`, and where `''` means "leave the
  key out", the setting the user asked for vanishes from the request without a word.

- **A `boolean` property is a hint too.** n8n type-checks only the properties that declare
  `validateType`, and this package declares none. Even then, `validateParameter` in `n8n-workflow`
  skips any value that starts with `=`, so a switch driven by an expression arrives as whatever the
  expression produced. Read every switch through
  `requireBoolean`, or `optionalBoolean` where an entry never added must leave the key out. Never
  read a switch for truth (`'false'` is a non-empty string and turns it on), never compare it with
  the boolean (`=== true` leaves `'true'` off), and never pass one to IBM untouched.

- **Nothing a response or a parameter carries is trusted to be a list.** `?? []` stands in for
  `null` and `undefined` only, so a reshaped body reaches `.filter` or `.map` and ends the item with
  a bare JavaScript message that names neither the operation nor the cause. Every collection read
  out of a body goes through `Array.isArray` first, and so does the gate list inside the `gates`
  collection, which an expression can set whole: `parseResults`, the trigger poll, `listAllJobs`,
  `workloadsOf`, `instancesOf`, `getLeastBusy`, `handleCircuitBuild`, `readBasisGates`,
  `readSupportedInstructions`, `uncoupledPairs` and the backend dropdown. No entry is read for a
  field before it is proved not to be null, which is enough, since reading a field of a string or a
  number does not throw. `parseResults`, `getLeastBusy`, `handleCircuitBuild` and the backend
  dropdown go further and prove it is an object. This shape has been found and closed in three
  releases now: 0.3.3, 0.5.0 and 0.6.0.

### What the node returns

- **A private job can be read only once.** The IBM spec for the `private` flag says: "the results
  can only be read once. After the results are read, they are deleted from the service." That makes
  `GET /jobs/{id}/results` a destructive read, so nothing behind it may throw away the body it
  returned. For that reason, Get Results reports a Register Name the body does not carry as
  `registerError` beside the pubs, instead of failing the item. It does so for the sampler and the
  serialized Qiskit encodings, whenever the body has names to list. The executor and noise learner
  encodings ignore Register Name.

- **A key of a shape this node builds holds `null`, never `undefined`.** A key set to `undefined` is
  gone once n8n has serialized the item. A workflow that tests for the `null` the documentation
  promises then finds no key at all, and an IF node comparing against null takes the wrong branch.
  Read a body field through a type check that ends in `null`, the way `queueLengthOf`, `deviceName`,
  `qubitsOf`, `processorTypeOf` and `waitTimeOf` do, instead of copying it into the returned object.
  An operation that hands the IBM body back untouched is exempt: that shape belongs to IBM, and the
  docs say so. `getLeastBusy` copied `name` and `qubits` that way until 0.6.0. A parameter counts as
  much as a body field: Session > Create copied an empty Session Mode into `mode` until 0.6.0, when
  an empty one started to keep the default `batch`.

### Errors and credentials

- **Re-wrapping an n8n error adds only `failure`.** `new NodeApiError(node, err, options)` hands back
  `err` itself when `err` is already a `NodeApiError`. It applies that one option and discards the
  rest, so the item index n8n points at cannot be attached that way. `asNodeError` writes it onto
  the instance instead, which is where it belongs. The transport wraps an IBM error where the
  request is made, before the index has reached it, and `asNodeError` is the single exit from the
  per-item loop.

- **No refusal repeats what a credential field holds.** n8n encrypts the API key and masks it, and
  `preAuthentication` hides the error and the response body of the token exchange, so the request
  body cannot surface it. A refusal that quoted the credential would undo all of that. The other two text
  fields, Instance CRN and API Version, take strings just as opaque, so those are the two a key
  gets mis-pasted into.
  - `checkApiVersion`, `requireCrn` and the account id check name the field and the shape it wants,
    and stop there.
  - Name a credential value only where the check in front of it has already proved that the value
    cannot be a secret. The deprecation warning names a version proved to be a date, and the shared
    identifier guard names a value made only of dots.
  - The rule covers what the node composes, not what IBM sends back. `enrichApiError` relays the
    IBM message unchanged, and its `code 1279` names the `Service-CRN` header it was given, measured
    with a CRN of the wrong region. A value IBM cannot parse as a CRN may draw `1241` or `1348`
    instead, whose text names nothing. So whether a mis-pasted key comes back inside an IBM sentence
    is up to IBM, and this package cannot promise it either way.
  - SECURITY.md states the rule for readers, with the `grep` that finds the three, and tells them to
    rotate such a key regardless, because Instance CRN is not a password field.

### IBM APIs

- **Array query parameters must be repeated keys** (`tags=a&tags=b`). The transport sets
  `arrayFormat: 'repeat'` for this. IBM silently ignores bracket encodings, so a filter would return
  everything instead of failing.

- **The Resource Controller is a second API on a fourth host.** `resourceControllerRequest` in
  `transport.ts` is the sibling of `ibmQuantumApiRequest`: the same IAM bearer token, the same 30
  second timeout and the same error unwrapping, but on `https://resource-controller.cloud.ibm.com`
  without the `/api/v1` base path: its endpoints carry their own `/v2`. The two Qiskit Runtime headers travel along, because the credential signs
  every request the same way. `tests/metadata.test.ts` reads every `https://` literal in
  `transport.ts` as a host the node talks to, and each one must have a row in the hosts table of
  SECURITY.md.

- **Every Resource Controller write carries a fresh `timestamp` in `parameters`.** IBM silently
  ignores a request whose `parameters` object is identical to the previous one. Set Cost Limit sets
  it to the current time, and a second write operation must do the same. Read `extensions` in the
  response, never `parameters`, which only echoes the last request.

### n8n rules

- **Do not name a parameter `mode`.** Observed live on 0.4.1: the n8n MCP server left a parameter
  named `mode` out of the type definition it hands AI workflow builders. `@n8n/workflow-sdk` treats
  `resource`, `operation` and `mode` as discriminator fields, which is the likely cause, although
  its path for community nodes was not traced end to end. Node version 2 renamed the session
  parameter to `sessionMode` for this reason, and `mode` survives only for version 1 workflows.

- **Renaming a parameter needs a new node version.** Add it to the `version` array, bump
  `defaultVersion`, and gate both parameters with `displayOptions.show['@version']`. Version 3 did
  the same for the cost limit: `instanceLimitRu` shows on version 3, `instanceLimit` on versions 1
  and 2.

- **Any options list of five or more entries, operation lists included, must be sorted by
  name,** and a numeric parameter named `limit` must default to 50. The n8n lint rules enforce
  both. Keep shorter lists sorted too.

- **Triggers must not set `usableAsTool: true`.** A polling trigger cannot run as a tool, and the
  current verification ruleset rejects it.

- **Only ten imports are allowed at runtime.** `no-restricted-imports` permits `n8n-workflow`,
  `ai-node-sdk`, `lodash`, `moment`, `p-limit`, `luxon`, `zod`, `crypto`, `node:crypto` and
  `@n8n/ai-node-sdk`, plus relative paths and devDependencies. `zlib` is not on the list, which is
  why the rates of the noise learner and QPY circuits are passed through encoded instead of decoded.
  A global such as `DecompressionStream` would slip past the rule, but the ruleset changes on its own
  schedule, and a workaround is the first thing to break.

- **The `n8n-workflow` pin follows the version n8n stable ships.** It is exact, not a caret, so it
  has to be bumped by hand. Check `npm view n8n-workflow@stable version` every week, since n8n opens a
  minor version on Tuesdays and ships patches on most weekdays, and run the whole suite on the new
  version in the same change. Do not ask
  `npm view n8n`: n8n 3 is not published to npm, Docker being its only distribution, so
  the `n8n` package there carries only the 2.x line, which still gets patches, and names a 2.x
  `n8n-workflow`.
  On 2026-12-18 the `stable` tag matched the release: n8n 3.6.8 ships `n8n-workflow` 3.6.2.

### Tooling and CI

- **CI installs npm 11 on every Node version before `npm ci`.** Node 22 ships npm 10, and npm 10
  and npm 11 disagree about optional peers. npm 11 leaves out the `ignore` that
  `@langchain/community`, deep in the `@n8n/node-cli` tree, declares as one, and npm 10 then refuses
  the lockfile with "Missing: ignore@7.0.18 from lock file" (the version follows the newest
  `ignore` 7 release). Dependabot writes its lockfiles with its own npm, newer than the npm 10 that Node
  22 ships, so every pull request it opened failed the Node 22 leg until CI moved that leg to npm 11
  too.
  - Write the lockfile with npm 11 and nothing else.
  - Keep the pin at 11, not latest: Node 26 ships npm 11, and npm 12 is a new major that could split
    the lockfile again.
  - `packageManager` in `package.json` names npm 11.21.3. The Dependabot image carries npm 12, but
    it runs npm through Corepack and honors that field, so its lockfiles come from npm 11 too. Keep
    the field and the CI step on the same major.
  - The same split showed up the other way round before 0.3.3 was tagged, when a lockfile npm 10
    wrote lacked the platform binaries npm 11 expects.

- **Lint fails on warnings.** `npm run lint` passes `--max-warnings 0`, because thirteen rules in
  the ruleset are `warn` and not `error`, and the verdict of the scanner counts only errors. Without
  the flag, a deletion that orphaned a file would pass CI green.

- **Read the verdict of the scanner, not its exit code.** Releases of the scanner before 1.2.0
  exited 0 on a failed scan, for a missing provenance attestation and for a 404 on the package name
  alike. Since 1.2.0 a failed check exits 2 and an incomplete scan exits 1, but `npm run scan`
  pipes it into `scripts/scan-verdict.mjs`, and a pipe keeps only the exit code of its last command.
  That script fails unless the scanner printed its own pass line, and `scan.yml` runs
  `npm run scan`, not the scanner. Keep it that way: the pass line is the one signal that has held
  across releases. The same script counts the lint warnings the scanner prints, which never fail a
  scan, and on GitHub Actions turns the count into an annotation on the run.

- **Tests and scripts are linted and formatted too.** `tests/` runs under the community-nodes
  ruleset plus the eslint and typescript-eslint recommended sets, `scripts/` under the eslint
  recommended set with Node globals, and `npm run format` covers both directories. The
  `eslint-plugin-n8n-nodes-base` rulesets stay on `package.json` and on the TypeScript under `nodes`
  and `credentials`. The community-nodes ruleset stays off `scripts/`, because it bans `process` and
  `setTimeout`, which the QA harness needs.

- **`no-console` is an error on every file the community-nodes ruleset covers:** `package.json`,
  `index.js`, the `.js`, `.ts` and `.json` under `nodes` and `credentials`, and `tests/**/*.ts`.
  `scripts/` may print, and so may any other extension the lint script reaches under those paths,
  such as a `.js` under `tests/` or a `.mjs` under `nodes/`, because each resolves to no rules at
  all. That covered list is the source glob of the verification scanner, which takes in the codex
  `.node.json` files as well as the TypeScript, plus the `index.js` its tarball leg lints, and
  `tests/`, which the gate never reads. Narrow one of the paths the scanner reads, and the narrowed
  path passes CI and fails the gate.

## Before you finish

```bash
npm run lint && npx --no -- n8n-node lint && npm run format:check && npm run build && npm run test:coverage
```

Coverage is a gate, not a report: 100 for statements, branches, functions and lines, so code added
without tests fails the build. `descriptions.ts` and the `*.node.ts` wrappers are excluded, but
`tests/node-routing.test.ts` covers the node dispatcher: it walks every operation the UI advertises
and fails if one is not routed.

The second command, `npx --no -- n8n-node lint`, is the official CLI over the same config, and CI
and `prepublishOnly` run it too. It refuses to run if `n8n.strict: true` comes back into
`package.json`, so leave that key out. Keep the `--no`
wherever the command is written: an unscoped `n8n-node` on the registry is a placeholder published
against dependency confusion, not this CLI. Without the flag, a checkout where `npm install` has not
run fetches that placeholder and lints nothing instead of failing.

When you add or change an operation or a parameter, update `llms-full.txt` in the same change. It
states parameter names and defaults, and a stale entry sends every future agent down the wrong path.
`tests/metadata.test.ts` enforces the minimum:

- every operation value and parameter name in `descriptions.ts` must appear in `llms-full.txt`;
- every operation name must appear in `README.md`;
- the operation count in `README.md`, `llms.txt` and `CHANGELOG.md` must equal what the UI
  advertises.

So adding an operation touches all four files, and the `EXPECTED` counts in
`tests/metadata.test.ts`, in the same change. If the operation reads without
spending quota, or the parameter changes a request, add it to `scripts/qa-run.mjs` as well. The
harness is the only check that runs against IBM, and `tests/metadata.test.ts` fails when the harness
names an operation the UI no longer has.

## Releasing

- **Date the section for this version in `CHANGELOG.md` before you tag:** `## X.Y.Z (YYYY-MM-DD)`,
  the shape every released section carries. The guard also takes a bare year and a prerelease
  version. `prepublishOnly` runs `scripts/release-guard.mjs` first. It reads
  the heading for the version `package.json` declares and stops the publish while it holds anything
  but a date, so a section still marked `(unreleased)` fails the release instead of shipping inside
  it. The date itself is yours to write: nothing writes it for you.

- **Tag `vX.Y.Z`, equal to the version in `package.json`, and publish through the release
  workflow.** It refuses to run from anything but a tag, and refuses a tag that is not the version
  in `package.json`, on a manual dispatch as much as on a release.
  - A version with a prerelease suffix goes out under the `next` dist tag, and so does a release
    marked as a pre-release. A release run reads that flag from the event, and a manual run reads it
    from the release of the tag.
  - A tag with no release to read leaves the suffix as the only test. So give a pre-release
    published from a bare tag a version like `0.7.0-rc.1`, and `latest` keeps pointing at the
    current release.

- **A draft release is safe.** The workflow listens for the `published` activity type, which GitHub
  fires when a release is published, whether it was created outright or published from a draft.
  Nothing runs while the draft is only saved.

- **Run `npm run scan` on the published package.** It checks the package against the live n8n
  verification ruleset, which changes on its own schedule.

- **Resubmit the package for n8n verification, and treat the release as unfinished until the
  listing moves.**
  - `api.n8n.io/api/community-nodes` holds a row per node type, each pinning one `npmVersion` next
    to the npm `dist.integrity` of that tarball as its checksum.
  - n8n refuses to install a community package with no checksum once
    `N8N_UNVERIFIED_PACKAGES_ENABLED` is off. That has been the default since n8n 3.0, and n8n Cloud
    already worked that way.
  - A checksum fits one tarball. Until n8n relists the package, the verified path installs the
    version those rows name, not the one on npm.
  - `0.2.2`, `0.2.3` and `0.4.1` never reached the registry at all, and `0.5.0` reached it 57 hours
    after its npm publish. n8n documents no update path for a node it has already verified, so
    neither figure is a schedule to plan around. CONTRIBUTING.md says the same under Releasing.

- **Ask the n8n team to fix two things in the listing.** Drop the retired "IBM Quantum Error Trigger
  (Unofficial)" preview entry from api.n8n.io, which ignores the `hidden` flag of the node. And
  correct the `displayName` on both trigger rows. They still read "IBM Quantum Trigger (Unofficial)"
  and "IBM Quantum Error Trigger (Unofficial)", the names 0.1.1 shipped, while the `nodeDescription`
  inside the same rows carries the names 0.3.3 renamed them to. Two relistings since that rename
  left the field as it was, so it is for n8n to change, not for the package.

- **The `readme-assets` screenshots stay as they are.** They are representative and are not
  retaken. They show the 0.5.0 panel, and their captions in the README say so.

## House style

Tabs, single quotes, and the formatting `npm run format` produces. Comments explain why a line
exists, not what it does, and are worth writing only where the reason is not visible in the code:
an IBM quirk, a rule that bit us, a value that looks arbitrary. Keep them short and plain. In prose,
use no em dashes and no apostrophes.
