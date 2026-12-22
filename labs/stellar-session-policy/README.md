# Growhaven session policy lab — Protocol 30

Protocol 30: SDK 30.0.0, Host 30.0.1, CLI 30.0.1 and pinned local OpenZeppelin 0.8 dependency port (not independently audited).

[Signed internal proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50723652179) and [real Relayer proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) passed. Account/policy/verifier WASMs 29,964 / 12,881 / 1,156 bytes; exact hashes enforced. Kit 0.11.1, JS SDK 17.5.0, Python SDK 17.0.2. Recovery only, 20/30/60 minutes and max 60 operations. No public service or identity migration.

From repository root:

```sh
bash contracts/stellar/tools/prepare_protocol30.sh
cargo generate-lockfile --manifest-path labs/stellar-session-policy/Cargo.toml
cargo test --locked --manifest-path labs/stellar-session-policy/Cargo.toml --workspace
```

Build all three WASMs with CLI 30.0.1 as in [Protocol 30 CI](../../.github/workflows/stellar-protocol30.yml). Use [Relayer proof guide](relayer/README.md). Do not run historical local provisioning/serving commands: scripts deliberately block the new release pending physical-wallet proof. No primary wallet secrets or public Auto-sign.

---

## Historical engineering record — not current instructions


## Current Protocol 30 source

The Rust workspace, browser signer and Python codec now use SDK 30 and the pinned local OpenZeppelin 0.8 port. From repository root run `bash contracts/stellar/tools/prepare_protocol30.sh`, then generate the session workspace lockfile, run native tests and build with Stellar CLI 30.0.1. Older deployment notes below are historical. The historical provisioning block has been superseded by the private Protocol 30 candidate below; public deployment remains blocked. The reviewed reader supplies the `oz-0.8` grant marker. No public Auto-sign is enabled. Historical deployment CI is pinned to its previous source and manual only.

Experimental, separate workspace. Disposable Testnet deployments and real World recovery through the sponsor API have been verified; not wired to the production wallet or gameplay. Uses the OpenZeppelin Policy trait from stellar-accounts 0.7.3 and Soroban SDK 26.1.0. The 0.7.3 baseline includes a security fix for delegated signers; do not use earlier accounts releases. Review later advisories before deployment.

The first grant allows only World execute(actor, 3073, [[Rest|Sleep|Drink]]) for the authorizing smart account. It binds the verified Testnet World address, one authenticated signer and rule ID, with ledger-time expiry (20/30/60 minutes), up to 60 approved operations, and uninstall revocation. This does not enforce network fee budgets or create an account. The OZ account must authenticate all contexts; no standalone policy is sufficient for authorization. Unit tests use mocked account authorization and are not evidence of real signatures. No existing G-account player or asset migration is supported. No frontend, mainnet or production changes. No production deployment artifact is published by CI.

Next: test through an actual OZ account and external verifier, implement owner-managed fresh grant/revoke, verify auth digest compatibility with pinned client, sponsor fee budgets, grant lifecycle and signed Testnet receipt. Never attach this policy to a session signer that can use a broader rule. Independent audit required.

See [design](../../docs/technical/stellar/session-authorization.md) and [OpenZeppelin policies](https://docs.openzeppelin.com/stellar-contracts/accounts/policies).

## Account and verifier milestone

The initial policy native tests passed (2/2); WASM compilation failed because the raw cargo command lacked Stellar CLI spec shaking. CI now installs the same checksum-verified CLI 26 used by the core and checks all three WASM sizes. The account wrapper adds a permanent owner rule, explicit owner-authenticated grant/revoke, one active recovery rule, fresh-key tracking and OpenZeppelin Ed25519 verifier. It exposes no generic rule-management or upgrade interface. Unit tests cover owner authorization and rule lifecycle. Signed host integration, actual deployment, sponsor fee budgets and physical wallets remain unverified; do not deploy or activate automatic signing based on this milestone alone. The configured verifier and policy are trust dependencies and their code hashes must be verified before any future deployment.

The second CI run passed three native tests and built the 11,822-byte policy; the account and verifier artifacts were missing because CLI selected only the root package. Explicit package builds now cover all three. A new signed host test uses the pinned OZ authorization digest and a local World ABI probe, with real Ed25519 verification and replay/quota/revocation assertions. This does not establish actual World or Testnet compatibility. CI is pending.

## Sponsor budget journal (stage 4 candidate)

Run `python3 -m unittest -v test_sponsor_budget` from this directory. The journal reserves the maximum fee in stroops before a hypothetical trusted sponsor signs; duplicate intents/envelopes, exhausted budgets, expired/revoked sessions and concurrent overspend are rejected. Failed/unknown submissions keep their reservation. This is a local accounting lab only; see the technical design for required XDR, signer, RPC and durable-storage integration. CI results for this candidate are pending.

## Isolated Testnet deployment candidate

CI #4 passed 11/11 tests. The separate workflow rebuilds and checks exact reviewed hashes, deploys only three session lab contracts with a disposable funded Testnet identity, and measures signed owner grant/revoke. The public report contains no seeds. No real player is created or migrated and World is not invoked. Deployment and lifecycle results are pending. The session authorization and sponsor integration gates remain open.

## XDR codec candidate

Testnet deployment #1 passed the owner lifecycle and verified all three deployed hashes. The new offline `test_session_xdr` suite uses pinned SDK 17.0.2 with address-bound credentials, exact recovery arguments, signature verification and unsigned envelope fee extraction. It is not a sponsor service or evidence of a signed World transaction. CI pending. No production activation.

## World proof candidate

CI #7 passed the XDR codec tests. The separate World proof workflow attempts actual delegated owner setup and a session-signed recovery with fresh disposable Testnet identities, enforced simulation and the local fee journal. Negative checks are simulation-only. This is not a production signer service. World proof #1 and API proof #2 passed. See the technical design for current milestones.

## Sponsor engine candidate

The shared panel bridge passed all four regression workflows. The isolated sponsor engine adds canonical signed-entry validation, server-built envelope, enforced simulation and atomic fee/sequence reservation. It requires a trusted server-side grant registry and durable shared journal. No HTTP endpoint, funded persistent sponsor, live registry or production enablement exists. Offline engine tests are pending.

## Latest verified status

[World Testnet Proof #2](https://github.com/ntfound-dev/Growhaven/actions/runs/50054653760): 24 checks passed, including live sponsor API, World state mutation, durable receipt, and replay/revocation rejection. [Policy Lab #12](https://github.com/ntfound-dev/Growhaven/actions/runs/50054653678) passed. The next proof uses the actual JavaScript browser signer with live grant reads; pending CI. Physical Varial, persistent service and game integration are not yet verified.

## Local physical-wallet harness

World Testnet Proof #3 passed 26 checks, including live JavaScript session signing. For a manual disposable Testnet trial, the loopback harness reuses the existing village auto-sign dialog. It requires a separately provisioned C-account whose owner is the connected Varial G-account, an existing character, the reviewed policy/verifier contract IDs, and a funded disposable sponsor. Do not use an existing mainnet identity.

From the repository root, install root dev dependencies and wallet dependencies:

```sh
npm ci --include=dev
npm ci --prefix packages/wallet/stellar
python3 -m pip install stellar-sdk==17.0.2
node labs/stellar-session-policy/build_wallet_lab.mjs
```

Historical manual configuration (superseded by the generated config below): keys `account`, `owner`, `policy`, `verifier`, `journal` (persistent absolute SQLite path), `global_cap`, `tx_cap`, `session_cap` (integer stroops), and `access_sha256` (SHA-256 hex of a randomly generated URL-safe 32-byte token). The candidate now requires a private OpenZeppelin Relayer; the local sponsor-secret mode is removed. Run:

```sh
python3 labs/stellar-session-policy/serve_wallet_lab.py --config /private/lab-config.json
```

Open http://127.0.0.1:8787/ in a supported desktop wallet browser; enter the operator token, connect the matching Testnet owner, enable auto-sign, check the grant receipt, try a permitted recovery, check its receipt, then revoke. This is a local test only. Unknown receipts remain blocked. The browser build and physical wallet compatibility are not yet verified; do not expose the local server publicly.

### Prepare the disposable account and sponsor

The account constructor requires owner authorization. An arbitrary wallet public address is not enough. The optional local provisioning command uses two distinct, funded disposable Stellar CLI aliases and the exact reviewed WASM artifacts. It creates a new smart account and a test farmer (including starter and wheat), then generates private lab configuration and a random access token outside the repository. It never migrates an existing player. The matching disposable owner must also be available in Varial for the physical test; do not share any secret with ChatGPT, the repo, or the sponsor service.

Use the pinned reviewed Protocol 30 session artifact from run 50722754721 and core manifest from 50720407858. Install CLI 30.0.1 and Python SDK 17.0.2. Configure the dedicated, funded private Testnet Relayer using the environment described in [Relayer setup](relayer/README.md). Then run:

```sh
stellar keys generate lab-owner --network testnet --fund
python3 labs/stellar-session-policy/provision_wallet_lab.py --owner lab-owner --core-manifest /private/core/manifest.json --wasm-dir /private/session-wasm --output "$HOME/growhaven-wallet-lab" --submit
```

The command asks for explicit Testnet confirmation, requires a new private directory, records each submission before broadcast, and never automatically retries uncertain results. CLI contract uploads/deployments use the CLI's fees; World setup transactions have a 10 test XLM per-transaction ceiling. The runner verifies all three deployed instance hashes and owner bindings, requires the original durable budget journal, and uses only the configured private Relayer. Use the generated lab-config.json with the local runner and enter the generated access token only in the local page. Physical wallet testing and this new provisioning command remain unverified; CI performs syntax and help checks only, no additional deployment.

### Protocol 30 private candidate status

AS-05 and AS-06 passed automated CI (50935672241, 50936175154). The operator-only provisioner and loopback server now use the same pinned code hashes and delegated owner format as the signed Protocol 30 proof. This is a candidate for an explicit physical-wallet trial, not an open public sponsor. No private deployment or real wallet acceptance has been executed in this revision. Existing G-account characters remain separate and no migration is performed. Keep all retained owner keys and Relayer credentials private.

Before the physical-wallet trial, run `python3 labs/stellar-session-policy/serve_wallet_lab.py --config /private/lab-config.json --check`. The private journal is bound to the generated identity, network, account and caps; missing, empty, mismatched or inconsistent journals are rejected. Do not recreate an older candidate config manually. Back up the private configuration and consistent SQLite database together; this local check cannot detect a malicious rollback of a complete historical database/configuration pair. The check does not open a listener or submit a transaction.
