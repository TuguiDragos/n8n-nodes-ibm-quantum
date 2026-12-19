<img src="./readme-assets/banner-contributing.svg" alt="Contributing" width="100%" />

Thank you for helping to improve this node. This guide covers the local setup and the checks that
run in continuous integration. Taking part here, in issues, pull requests or discussions, means
following the [Code of Conduct](CODE_OF_CONDUCT.md). If you point an AI coding agent at this
repository, [AGENTS.md](AGENTS.md) has the conventions it should follow.

## What to work on

Bug reports and pull requests are both welcome. For anything larger than a fix, open an issue first
with the [feature request template](.github/ISSUE_TEMPLATE/feature_request.yml) and describe the
operation or option you need, so the shape can be agreed on before you write it.

- Easiest to accept: wider coverage of the IBM Qiskit Runtime API, clearer error messages and
  stronger tests.
- Hardest to accept: a new runtime dependency. The package ships with none today, only a peer
  dependency on `n8n-workflow`.

## Prerequisites

Node.js 26 LTS and npm. n8n 3.6 and later require Node 26, so develop and test against it. n8n
2.36 up to 3.5 require Node 24. Node.js 22 still lints, builds and tests the package, and CI runs
all three, because n8n 2.35 and older run on it (they ask for 22.22 or newer) and `engines.node`
stays `>=22`.

## Setup

```bash
npm install
```

`isolated-vm`, a native development dependency that `n8n-workflow` pulls in, is not needed to lint,
build or test this package. Its version 7, the one `n8n-workflow` pulls in now, declares Node 24 or
newer. Skipping its install scripts saves the download and keeps the install working on any Node
release it has no prebuilt binary for, which is what CI does on every version:

```bash
npm install --ignore-scripts
```

## Running it in n8n

Lint and tests say nothing about how the node looks or behaves in the editor, so load a build into a
real n8n. n8n 3 is published only as a Docker image, so mount the build into the custom extensions
folder of the container. From this repository:

```bash
npm run build
```

```bash
docker run -it --rm -p 127.0.0.1:5678:5678 -v n8n_data:/home/node/.n8n -v "$PWD/dist":/home/node/.n8n/custom/n8n-nodes-ibm-quantum:ro n8nio/n8n:stable
```

Open <http://localhost:5678> and search the nodes panel for "IBM Quantum".

- A build loaded this way is a custom extension, so its node types are `CUSTOM.ibmQuantum`,
  `CUSTOM.ibmQuantumTrigger` and so on, not the `n8n-nodes-ibm-quantum.` names an installed package
  gets. `scripts/qa-run.mjs` takes `QA_PREFIX=CUSTOM` for them.
- Restart the container after each rebuild. On n8n 3.6.8, on 2026-12-18, this loaded all four node
  types, the AI tool variant included.
- On an n8n 2.x installed from npm, `npm link` into `~/.n8n/custom` works as well. Since n8n 2.29.0
  (30 June 2026) a symlinked community node is reloaded without a restart when n8n runs with
  `N8N_DEV_RELOAD=true`, which `n8n-node dev` sets. A normally started n8n still needs a restart.
- `npm run dev` keeps TypeScript compiling in the background, but it does not copy the icons or the
  codex `.node.json` files, so run the full build after touching those.

## Checks

| command | what it does |
| :-- | :-- |
| `npm run lint` | ESLint with the n8n rules, where a warning fails too. See [What the lint covers](#what-the-lint-covers) |
| `npx --no -- n8n-node lint` | The lint the n8n verification process runs, through the official `@n8n/node-cli`. See [The n8n CLI lint](#the-n8n-cli-lint) |
| `npm run format` | Prettier over `nodes`, `credentials`, `tests` and `scripts`. `npm run format:check` is the same check without writing, and CI runs it |
| `npm run build` | Compiles TypeScript, then copies the icons and the codex `.node.json` files into `dist` |
| `npm test` | Vitest, the full unit suite |
| `npm run test:coverage` | The same suite with coverage, checked against the thresholds in `vitest.config.mts` |
| `npm run scan` | The official n8n community package scanner, run against the published package before it is submitted for verification. See [The scan](#the-scan) |

CI runs `lint`, `n8n-node lint`, `format:check`, `build` and `test:coverage` on three Node versions:

- Node 26 LTS, the version n8n has required since 3.6.
- Node 24, which n8n 2.36 up to 3.5 require.
- Node 22, which n8n 2.35 and older still run on.

Coverage is a gate, not a report. The thresholds in `vitest.config.mts` are 100 for statements,
branches, functions and lines, so a new line without a test fails the build. Please run those five
checks before you open a pull request.

### What the lint covers

- `package.json`, `index.js` and every `.js`, `.ts` and `.json` file under `nodes` and
  `credentials`, the codex `.node.json` files included: the n8n community-nodes ruleset and `no-console`. `eslint-plugin-n8n-nodes-base`
  also runs on `package.json` and on the TypeScript under `nodes` and `credentials`.
- `tests`: the community-nodes ruleset, `no-console`, and the eslint and typescript-eslint
  recommended rules.
- `scripts`: the eslint recommended rules, with Node globals.

It runs with `--max-warnings 0`, so a warning fails it. Thirteen rules in the n8n ruleset ship as
`warn`, not `error`, among them `no-dead-files`, and the verdict of the scanner counts only errors.

These are the rules the verification scanner applies, at the severities it applies them, except
`valid-codex-file`. That rule is off here for the codex files: it wants `nodeVersion` to match the
version of the node, "3.0" for the action node now, while the n8n reviewers accept only "1.0". It
is a warning for the scanner, which counts only errors. Its source leg reads `package.json`,
`nodes` and `credentials`. Its tarball leg adds `index.js` and the compiled `dist`, and that `dist`
is the only thing either leg reads that this lint does not. No test and no script is in either
scope. A clean lint on its own is still not a clean scan: see
[The scan](#the-scan).

### The n8n CLI lint

`npx --no -- n8n-node lint` is `eslint .` with the `eslint.config.mjs` of this repository. Every rule
there names the paths it applies to, so the config puts no rule on the one file the command reaches
beyond the lint script: `.prettierrc.js`.

- It runs without `--max-warnings 0`, so it is the same run minus the threshold, not a complement
  to it. The thirteen `warn` rules still print, and it still exits 0 on them.
- What it adds is the process check, and that one extra file. A `.prettierrc.js` that does not
  parse, that names a rule that does not exist, or that turns a rule on at `error` in a comment and
  then breaks it, fails this command while `npm run lint` stays green.
- It refuses to run while `package.json` has a truthy `n8n.strict` next to a custom config, which is
  why that flag is gone. `false` is accepted, and the ruleset errors on anything that is not a
  boolean.
- Keep the `--no`. An unscoped `n8n-node` on the registry is a placeholder published against
  dependency confusion, not this CLI. Without the flag, a checkout where `npm install` has not run
  fetches that placeholder and lints nothing instead of failing.

CI runs it.

### Live checks against IBM

None of the checks above touches IBM. `scripts/qa-run.mjs` does. Pointed at a running n8n with the
node linked in, it:

1. creates workflows through the n8n public API: webhook workflows that together run every read
   operation, the local circuit guards and the session and job lifecycles, and one per polling
   trigger, which it activates and then waits for;
2. runs them against your account and prints the output of each node;
3. deletes the workflows again.

It needs `N8N_API_KEY` and `QA_CRED_ID`, the id of the IBM Quantum credential in that n8n.
`N8N_BASE`, `QA_CRED_NAME`, `QA_BACKEND`, `QA_PREFIX` and `KEEP=1` are optional. The Noise Learner and identity probe
phases run only with `QA_NOISE_LEARNER=1` and `QA_IDENTITY_PROBE=1`. The Sampler and Estimator phases
submit real jobs and spend QPU quota, so this is a release check, not a pull request check.

### The scan

`npm run scan` inspects the package already published on npm, so it cannot run on a pull request. It
also does more than lint:

- it checks the npm provenance attestation;
- it fetches the source commit that attestation points at, and lints it;
- it lints the published tarball separately, because provenance pins the source and not the build
  output.

The script pipes the scanner into `scripts/scan-verdict.mjs`, which passes its output through and
exits 1 on anything that is not a pass. Releases of the scanner before 1.2.0 exited 0 even on a
failed scan. Since 1.2.0 a failed check exits 2 and an incomplete scan exits 1, but a pipe keeps only
the exit code of its last command, so the verdict of `scan-verdict.mjs` is what counts. The
script also counts the lint warnings the scanner prints. They never fail a scan, but a later ruleset
may turn them into errors, so on GitHub Actions the count becomes an annotation on the run.

The scan also runs every month in `scan.yml`, against whichever ruleset is current at that moment,
not the one this repository pins. The n8n verification ruleset changes independently of this
repository, and it has already broken a release that was compliant when it shipped. The scheduled
job runs `npm run scan`, so it fails on a failed scan.

## Releasing

Publishing to npm is not the step that makes a version available.

- The n8n community node registry at `api.n8n.io/api/community-nodes` holds one row per node type in
  this package. Each row pins a single `npmVersion` next to the npm `dist.integrity` of that tarball
  as its checksum, with the earlier verified versions and their checksums listed beside it.
- n8n hands that checksum to its installer, and refuses to install a community package without one
  whenever `N8N_UNVERIFIED_PACKAGES_ENABLED` is off. That has been the default since n8n 3.0, and n8n
  Cloud already worked that way: n8n documents that unverified community nodes are not available
  there at all.
- A checksum fits one tarball and no other. Until n8n relists the package, the verified path
  installs the version those rows name, whatever the npm `latest` tag points at.

`0.2.2`, `0.2.3` and `0.4.1` went to npm and never reached the registry. `0.5.0` reached it 57 hours
after it was published. n8n documents how to submit a node for verification, but says nothing about
updating one it has already verified, so those 57 hours are a single measurement, not a schedule.
Read the rows back before you treat a release as delivered. [AGENTS.md](AGENTS.md) has the rest of
the sequence.

## Style

- Prettier handles formatting, and CI checks it, so run `npm run format` before you push.
- Keep code comments minimal and in plain English.
- Short, imperative commit messages are welcome, for example "Add backend filter".

## License

Contributions are accepted under the [MIT license](LICENSE) that covers this repository. The Code
of Conduct is the one exception: it is shared under CC BY-SA 4.0, as its Attribution section says.
