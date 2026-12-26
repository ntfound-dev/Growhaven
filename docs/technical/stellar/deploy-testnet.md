# Stellar Testnet deployment

**V0.1.6 Testnet is deployed:** see [contract addresses and release status](current-status.md). Use `tools/release/stellar/deploy_v016_testnet.py` only for an intentional fresh world. Do not redeploy merely to repeat a readback. The older Disabled-settlement helper remains historical.

Use the verified [CI build artifact](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008), protocol30-sdk30-0. Extract all six .wasm files to one directory and compare hashes with build-report.json. No local WASM rebuild or long population benchmark is required.

## Preparation (Linux x86_64 or WSL)

Use [Stellar CLI 30.0.1](https://github.com/stellar/stellar-cli/releases/tag/v30.0.1). The Linux x86_64 binary does not run directly on Android Termux; use a PC/WSL or compatible Linux environment. Core deployment requires Python 3 without pip dependencies.

```sh
stellar --version
stellar keys generate gh-testnet --network testnet --fund
stellar keys address gh-testnet
```

Use a new dedicated Testnet account. Never share a seed or private key in chat, GitHub or logs. Friendbot supplies test XLM, not mainnet funds. Do not recreate an alias already in use. The script verifies the official RPC and the Test SDF Network ; September 2015 passphrase; there is no mainnet option.

## Plan and deploy core

From the repository root, adjust the artifact directory:

```sh
python3 tools/release/stellar/deploy_testnet.py \
  --source gh-testnet --wasm-dir "$HOME/growhaven-wasm" \
  --manifest "$HOME/growhaven-testnet/manifest.json"
```

This reads RPC, checks sizes and prepares salts, predicted addresses and a manifest. It sends no transaction. Compare all six hashes against build-report.json. Save the manifest, which contains no secrets. If the plan is correct, repeat with --submit:

```sh
python3 tools/release/stellar/deploy_testnet.py \
  --source gh-testnet --wasm-dir "$HOME/growhaven-wasm" \
  --manifest "$HOME/growhaven-testnet/manifest.json" --submit
```

Confirm TESTNET locally. Upload and deployment are separate. The order is Rules, Ranking, Settlement (Disabled), Commerce, World (Review Disabled). Verify every instance hash via RPC, reciprocal bindings and disabled conversion. The script does not automatically change frontend configuration.

On failure, preserve the manifest and salt. Inspect the transaction hash in CLI output, explorer, code hash and ledger. If the instance is absent and status is submitting, the script stops safely; only after confirming failure or non-inclusion should the operator change that row back to planned. If a previously verified instance is missing, investigate archival or reset instead of automatically creating a replacement. Never run two instances against the same manifest.

## TGROW separate deployment

TGROW requires distinct controller and registrar authorities, both authorized during construction, and a future launch timestamp. The disposable proof is already verified; do not activate that instance or repeat deployment solely to reproduce evidence. Use the verified explicit two-authority SDK path. Do not bypass constructor authorization. The separate Python 17.0.2 SDK helper uses the controller as the source and the registrar as a separate identity. Use local Testnet accounts only. Following confirmation, keys are read from CLI storage into process memory, not printed or persisted in the manifest.

```sh
stellar keys generate gh-registrar --network testnet --fund
python3 -m venv "$HOME/gh-stellar-venv"
source "$HOME/gh-stellar-venv/bin/activate"
python -m pip install stellar-sdk==17.0.2
```

The TGROW helper requires an existing manifest: it does not generate salts or a deployment plan from an empty file. For a disposable reproduction use the pinned [TGROW proof workflow](../../../.github/workflows/stellar-tgrow-testnet.yml) and [planner](../../../tools/release/stellar/plan_grow_proof.py), which create a separate manifest for two disposable identities. Do not use the previous core manifest or disposable token ID for a persistent deployment. A new operator-controlled token requires a separately reviewed manifest containing network, rpc, source controller, and contracts.grow with predicted contract id, salt, exact SHA-256 and status planned. Derive the ID from the controller and salt using the pinned CLI. Preserve the manifest and identity; never replace an uncertain plan. The constructor config is recorded by the non-submit helper before authorization.

For an explicitly reviewed new token plan, select and preserve a future launch timestamp. The operator-controlled planner below validates the pinned token artifact and distinct local public identities, derives a new contract ID and exclusively creates the manifest required by deploy_grow.py. It cannot sign or submit. Back up both identities outside CI; do not use disposable proof accounts. Choose the launch only when the pre-launch distribution plan is ready.

```sh
LAUNCH=$(python -c 'import time; print(int(time.time())+7*86400)')
python3 tools/release/stellar/plan_persistent_grow.py \
  --source gh-testnet --registrar gh-registrar --launch "$LAUNCH" \
  --wasm "$HOME/growhaven-wasm/grow_stellar.wasm" \
  --manifest "$HOME/growhaven-token/manifest.json"
```

Use the same launch value recorded in the manifest for the following constructor check. Do not generate a new timestamp after planning. The following example assumes the same shell:

```sh
python tools/release/stellar/deploy_grow.py \
  --source gh-testnet --registrar gh-registrar --launch "$LAUNCH" \
  --wasm "$HOME/growhaven-wasm/grow_stellar.wasm" \
  --manifest "$HOME/growhaven-token/manifest.json"
```

Review the plan and repeat the identical command with --submit. Confirm TESTNET TGROW locally. Upload WASM, simulate create_contract_v2, sign registrar authorization and controller envelope, then verify the receipt, code hash, distribution_config and reserve. Do not activate settlement or conversion before audit. The helper uses non-root recording followed by signed ENFORCE simulation. [Constructor proof and readback](https://github.com/ntfound-dev/Growhaven/actions/runs/50740710766) succeeded with disposable authorities; that instance is NOT a usable public currency. Do not redeploy it merely to repeat the proof. For a persistent token, prepare a separate token-only manifest with a new salt, controller source, pinned hash and distinct registrar, not the old core deployer's manifest.

References: [CLI deployment source](https://github.com/stellar/stellar-cli/blob/v30.0.1/cmd/soroban-cli/src/commands/contract/deploy/wasm.rs), [Python SDK authorization](https://stellar-sdk.readthedocs.io/en/stable/api.html#auth).

## V0.1.6 fresh world with TokenTreasury

The approved V0.1.6 Testnet deployment uses a new Friendbot-funded identity set, TGROW with retained Testnet authorities, Settlement `TokenTreasury`, and a Referral reviewer. Conversion stays disabled.

```sh
python3 tools/release/stellar/deploy_v016_testnet.py \
  --wasm-dir "$HOME/growhaven-v016-wasm" \
  --session-wasm-dir "$HOME/growhaven-v016-session-wasm" \
  --manifest "$HOME/growhaven-v016-testnet/manifest.json"
```

Review the plan, then repeat with `--submit` and confirm `TESTNET V016`. After launch, treasury and faucet claim `public_presale` grants. Testers receive TGROW from `grow_faucet_testnet.py`. Smart Accounts are enrolled with `enroll_smart_account.py`. Never print or commit secret keys.

## GitHub Actions core deployment

The Stellar Testnet Core Deployment workflow uses artifact run 50719451008, verifies hashes, creates a disposable Friendbot-funded Testnet identity, and deploys five gameplay contracts with Disabled configuration. The current Protocol 30 request is tools/release/stellar/requests/2026-12-21-protocol30-core.json; do not rerun without an explicit new deployment plan. It does not rebuild WASM or run population benchmarks. The verified core run is [50720407858](https://github.com/ntfound-dev/Growhaven/actions/runs/50720407858).

The disposable core deployer is not retained or published because the core contracts have no mutable deployer authority. The public manifest shows progress if a run fails; a new run creates new addresses. The predicted TGROW address from the disposable deployment is not reusable. TGROW needs a separate plan with persistent controller and registrar identities controlled by the operator. Artifacts contain no secrets. Frontend deployment is independent.

## Post-deployment verification and recovery

Verify instance code hashes, binding, receipt and TTL. Reuse the verified manifest for smoke tests; do not redeploy to repeat a smoke. The signed four-profession test is documented [here](testnet-verification.md). Test authorization failure, rollback, inventory, Coin and ranking. Network-specific IDs may become unavailable after Testnet resets or archival. Gno remains unchanged.

The public browser client is deployed separately. See [getting started](getting-started.md) and [release status](current-status.md) for the current production SHA and physical-wallet acceptance limitations.

## Settlement activation boundary

The deployed Settlement constructor received `StakeConfig::Disabled`. There is no public reconfiguration method, and World binds its Settlement address at construction. Changing the frontend flag cannot activate custody. A token-enabled candidate therefore requires a separate deployment and an explicit migration or fresh-world decision before changing the production route. Keep the existing five-contract world and its player data intact. The browser's read-only settlement panel verifies conversion/checkout flags, custody, the player's position, reserve accounting and treasury; unknown or unexpected data leaves token operations locked. The disposable TGROW proof is never a funding source. A persistent token needs retained separate controller and registrar, a reviewed entitlement and funding plan, and actual transferable released balances. An exact SEP-41 approval must precede any candidate stake or reserve funding. Test withdrawal after unlock, stale conversion nonce, reserve exhaustion and atomic rollback before considering activation. No admin mint or monthly quota is introduced.

### Read-only candidate verification

The separate `verify_settlement_candidate.py` helper accepts a verified operator-controlled token manifest and a separate five-module candidate manifest. The latter must explicitly record `settlement: TestSettlement`, `review: Disabled`, `token` (the actual token ID), `activation_authorized: false`, the Testnet network/RPC, and verified module rows matching the reviewed core WASM hashes. The existing core deployer remains Disabled-only. The separate candidate deployer described below supplies this manifest; no candidate deployment is implied. The verifier rejects overlap with the public core, checks live code hashes, token authorities and metadata, reciprocal bindings, conversion flags, and independent SEP-41 balance versus custody liabilities. An empty reserve is reported as unfunded, not ready for conversion. It uses simulation only and never signs, funds or changes configuration. Run only after a separately reviewed candidate deployment exists:

```sh
python3 tools/release/stellar/verify_settlement_candidate.py \\
  --source gh-testnet \\
  --token-manifest "$HOME/growhaven-token/manifest.json" \\
  --candidate-manifest "$HOME/growhaven-candidate/manifest.json"
```

A passing verification is not permission to activate or migrate. RPC reads are sequential and can change between calls; investigate or repeat a mismatched snapshot, never treat it as an atomic audit. Verify released reward funding provenance, signed gameplay and withdrawal/replay tests, archival and the explicit player migration decision separately. The offline fixture does not establish live deployment evidence.

### Prepare an isolated token-bound candidate

After deploying and verifying a retained-authority TGROW token, use the same reviewed Protocol 30 artifacts and a separate local funded Testnet identity. The new helper defaults to planning only. It pins the five WASM hashes and predicted IDs, checks the token constructor and rejects overlap with the current public core.

```sh
python3 tools/release/stellar/deploy_settlement_candidate.py \
  --source gh-testnet \
  --token-manifest "$HOME/growhaven-token/manifest.json" \
  --wasm-dir "$HOME/growhaven-wasm" \
  --manifest "$HOME/growhaven-candidate/manifest.json"
```

After review, an operator may run the same command with `--submit` and type `TESTNET CANDIDATE` locally. This uses Python stellar-sdk 17.0.2, typed constructor arguments, enforced simulation, a 10 Testnet XLM ceiling per create-contract transaction (WASM upload fees separate), and a receipt journal. A failed or uncertain submission stops rather than silently creating replacement addresses. The candidate uses TestSettlement (staking and funded conversion, no token checkout), not TestCommerce. No automatic funding, player migration, public frontend switch or token approval is performed. Offline tests cover planning and constructor order only; the signed deployment path has not yet been exercised on Testnet. Keep the existing world available.
