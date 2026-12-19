<img src="./readme-assets/banner-security.svg" alt="Security policy" width="100%" />

## What this node can access

You do not have to take anything below on trust. Most claims can be checked with one `grep` or one
command, and the others say what was measured live.

### Your credentials

- n8n keeps your IBM Cloud API key as an encrypted credential. This package stores no credential
  data of its own. Its only state is the trigger cursor described below.
- The key is read in exactly one place, `preAuthentication` in `IbmQuantumApi.credentials.ts`,
  where it is exchanged with IBM IAM for a short-lived bearer token. The string `apiKey` appears
  nowhere under `nodes/`.
- Every other request goes through `httpRequestWithAuthentication`, so n8n adds the token itself.
  The node loads the credential only for Region, API Version and Instance CRN, and never touches
  `apiKey` or `sessionToken`.
- The token field is marked as expirable, so n8n keeps the token and fetches a new one when IBM
  answers 401. An IAM token lasts 3600 seconds.
- If the token exchange fails, the error you see is built from an allowlist: the HTTP status and
  the public IBM error code, nothing else. The underlying error can carry the request body, which
  holds the API key, so its message and response body are never shown.

### What an error can repeat

No refusal the node raises repeats what a credential field holds. That matters, because such a
message is copied into the workflow item, into the error n8n saves with the execution, and into the
context of an AI Agent that calls the node as a tool.

- The three refusals that read a credential field name the field and the shape it wants, and stop
  there. `grep -n 'checkApiVersion\|requireCrn\|ACCOUNT_ID_PATTERN' nodes/IbmQuantum/*.ts` finds
  them.
- Two messages do name a credential value, and in each one the check before it has already proved
  that the value cannot be a secret. The deprecation notice names an API Version proved to be a
  calendar date, and the shared identifier guard names a value made only of dots.

IBM errors are relayed word for word, and one of them can quote the credential back:

- The Instance CRN travels as the `Service-CRN` header on every authenticated request
  (`grep -n 'Service-CRN' credentials/IbmQuantumApi.credentials.ts`).
- `enrichApiError` puts the IBM message on the node error unchanged
  (`grep -n 'ibm.message' nodes/IbmQuantum/transport.ts`). Whatever IBM writes lands in the item,
  in the saved execution and in the context of an AI Agent.
- What has been measured is a CRN from the wrong region. IBM answers `code 1279`,
  "Instance ... not found.", and names the CRN it was sent.
- What a value that is not a CRN at all draws has not been measured. The IBM registry has two
  codes for that case whose text has no room for the value: `1241` "Invalid CRN." and `1348`
  "Invalid CRN format. The CRN must have the expected number of fields." So the choice is up to
  IBM, not to this package.

Treat a key that has been in the Instance CRN box as exposed, and rotate it, whatever IBM answered.
That box is not a password field, so the value stays readable in the credential form, and it is sent
to IBM on every authenticated request. `grep -n 'password: true' credentials/IbmQuantumApi.credentials.ts`
finds the two fields that are: API Key and the hidden session token.

### Where requests go

Four hosts, and no others:

| host | used for |
| :-- | :-- |
| `iam.cloud.ibm.com` | exchanging the API key for a short-lived token |
| `quantum.cloud.ibm.com` | Qiskit Runtime, US East instances |
| `eu-de.quantum.cloud.ibm.com` | Qiskit Runtime, EU (Germany) instances |
| `resource-controller.cloud.ibm.com` | IBM Cloud Resource Controller, only for Account > Get Many Instances and Account > Set Cost Limit |

No telemetry, no analytics, no third party of any kind.

- The Resource Controller calls carry the same bearer token. Because the credential adds its
  headers to every authenticated request, they also carry the `Service-CRN` and `IBM-API-Version`
  headers, which that API does not define.
- Every request the node itself sends has a 30 second timeout.
- The credential Test button and the IAM token exchange run through the n8n helpers, so they keep
  the n8n defaults instead.

### What gets written down

The node itself never touches the filesystem. The polling triggers keep a cursor, the ids of the
jobs they have already seen, in the static data n8n keeps for the workflow, so a poll does not emit
the same job twice. n8n 3.4 and later store it in their `poller_state` table. That cursor holds no credentials.

The node writes to the n8n log only through the n8n logger: the API Version deprecation notice and
each submit warning. The deprecation notice also shows as a hint under the output of the node.
Neither carries a credential value. The notice names a version already proved
to be a date, and a warning names gates, angles, qubit pairs and the backend.

## Reporting a vulnerability

Report security issues privately, never as a public issue.

- The preferred route is the GitHub
  [Report a vulnerability](https://github.com/TuguiDragos/n8n-nodes-ibm-quantum/security/advisories/new)
  form. It opens a private advisory that only you and the maintainer can see.
- Email to **[contact@tuguidragos.com](mailto:contact@tuguidragos.com)** works just as well.

Include a description, the steps to reproduce and the affected version. Expect a first answer
within a few business days. Research done in good faith is welcome.

In scope: the code of this package, its credential handling, and what it publishes to npm.

Out of scope, because they belong to someone else and are fixed faster at the source:

| not this package | report it here |
| :-- | :-- |
| n8n itself, including everything reachable through the `n8n-workflow` peer dependency | [n8n security policy](https://github.com/n8n-io/n8n/security/policy) |
| the IBM Quantum Platform API | [IBM PSIRT](https://www.ibm.com/trust/security-vulnerability-management) |

## Supported versions

The latest published version gets security fixes. Older versions get none, so upgrading is the
fix. A security release is recorded in [CHANGELOG.md](CHANGELOG.md) like any other change.

## Supply chain

### How this package is published

- Publishing runs from a tag, through npm trusted publishing over OpenID Connect. It starts on a
  GitHub release, or on a manual run of the same workflow pointed at that tag. Either way, the job
  stops unless the tag is the version `package.json` declares.
- No workflow uses an npm token. Publishing authenticates through trusted publishing, so there is
  no token for a workflow to leak.
- Every release carries a provenance attestation that ties the tarball to the public commit it was
  built from.
- The job that holds the OIDC token installs with no dependency cache, as `actions/setup-node`
  advises for a publishing workflow. A poisoned cache is a way to hand that token to the code it
  restores.

You can check the attestation without installing anything:

```bash
npm view n8n-nodes-ibm-quantum dist.attestations
```

### What is in the package

| what | detail |
| :-- | :-- |
| compiled JavaScript | the node, its two triggers, the credential and their helpers |
| type declarations and source maps | the maps carry the relative source path and the position mappings, never source content |
| icons | 4 SVGs, light and dark, for the node and the credential |
| codex files | 3, giving each node its picker category, aliases and documentation links |
| documentation and license | `README.md`, `LICENSE`, `llms.txt` and `llms-full.txt` |
| package files | `package.json`, and an `index.js` that exports an empty object |

There are no runtime dependencies at all: `npm ls --omit=dev --all` prints `(empty)`. To list the
exact contents of a published version:

```bash
npm pack --dry-run n8n-nodes-ibm-quantum@<version>
```

### Reading a scanner report

Scanners such as Socket report alerts for the whole dependency graph. For this package, that graph
is not what it seems at first glance.

What a scanner walks is the single **peer** dependency, `n8n-workflow`. This package does not
install it: n8n provides it, and every n8n community node declares it the same way, because that is
how the n8n node API is used. Alerts from that tree, here as of `n8n-workflow` 3.6.2, still show up
under the name of this package:

| alert | where it actually comes from |
| :-- | :-- |
| install scripts, native code | `isolated-vm`, via `n8n-workflow` and `@n8n/expression-runtime` |
| dynamic code execution | `recast`, `ast-types`, `esprima-next` |
| network access | `axios` |
| unmaintained packages | `md5`, `ssh2` |

The code of this node calls none of it: it imports only the error classes, `sleep` and the types of
`n8n-workflow`, and inside n8n those come from the copy n8n itself provides. None of it changes when
you install this package. An alert count on a scanner page is about the n8n runtime you already trust to run n8n at
all.

### Open advisories

There are ten right now, on six packages, all moderate except one. `npm audit` reports them as 33
findings, 27 moderate and 6 high, because it also counts every package on the path to them. None
is critical. They come with the development tools n8n requires and with `n8n-workflow` itself:

| package | advisories | reached through |
| :-- | :-- | :-- |
| `css-what` | GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff | the n8n lint plugin |
| `glob` | GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g | `@n8n/node-cli` |
| `minimatch` | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | the lint plugin and `@n8n/node-cli` |
| `semver` | GHSA-rfgr-cjwv-66j6 | `@n8n/utils`, which pins it at exactly 7.7.3 and comes with `n8n-workflow` 3.6.2, the lint plugin and `@n8n/node-cli` |
| `uuid` | GHSA-w5hq-g745-h8pq | `@n8n/node-cli` only, through its `@langchain` packages. `n8n-workflow` 3.6.2 pins the fixed 11.1.1 |
| `zod` | GHSA-mrhx-c7xc-m3w5, the high one | `@n8n/node-cli` and `n8n-workflow` 3.6.2 |

Seven release sections in [CHANGELOG.md](CHANGELOG.md), from 0.2.2 to 0.7.0, record where
`npm audit` stood at the time. `grep -n 'npm audit' CHANGELOG.md` finds them.

None of them can be closed from here. `npm audit` offers no fix for any of the six packages,
because each one sits behind a pin in the n8n tools or in `n8n-workflow`:

- The lint plugin requires `css-select` 6, which holds `css-what` at 7, while the fix is 8.1.0.
- The CLI pins `rimraf` 6.0.1, which holds `glob` at 11, while the fix is 14.0.6.
- `minimatch` has its fixes only in 11.x, and the plugin and the CLI require 10.x.
- The n8n verification rules forbid an `overrides` entry in a community node package, so these
  wait on n8n.

What did have a fix in range is fixed: `vite` 8.4.4, `cross-spawn` 7.1.2, `undici` 7.30.5,
`follow-redirects` 1.16.3, `handlebars` 4.7.10, `qs` 6.17.1 and `stream-json`, the last three
through `@n8n/node-cli` 1.7.3. The twelve `axios` advisories that 0.6.1 recorded went away with
`n8n-workflow` 3.6.2, which pins the fixed `axios` 1.20.0.

Whatever the count is when you read this, it describes the development tree only. The published
package declares no `dependencies`, only a peer on `n8n-workflow` that n8n itself provides, so
installing this package adds nothing for `npm audit` to walk. You can check both claims against the
version you have:

```bash
npm ci --ignore-scripts && npm audit   # the development tree
npm ls --omit=dev --all                # what ships, which prints (empty)
```

A new finding is handled the same way: no `overrides`, a bump of `n8n-workflow` only to the version
the stable n8n release ships, which `npm view n8n-workflow@stable version` reports, and a note in
this section until it clears. `npm view n8n` no longer answers that question: n8n 3 is not
published to npm, so the `n8n` package there carries only the 2.x line, which still gets patches.
