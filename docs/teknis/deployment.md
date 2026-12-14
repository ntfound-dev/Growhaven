# Testing and deployment

For workstation setup, Redis integration and native Gno tests, follow [local development and testing](local-development.md). Node.js 24 recommended.

```sh
npm ci
npm run check
npm run build
```

Focused estate test: `node --test tools/tests/frontend/world/growhaven-estate-rendered-access.test.mjs`. Frontend, browser acceptance and V013 route CI are relevant frontend gates. Do not weaken assertions. Legacy tests and million-player benchmarks need not be repeated for unrelated documentation or UI changes.

## Historical Onyx V015

1. Prepare the bundle and manifest for the reviewed commit.
2. Run candidate CI and World/Market simulations.
3. Review the results and obtain separate deployment approval.
4. Verify the receipt, live status, published source, actor, market initialization and session policy.
5. Only then consider enabling the candidate route and running acceptance.

[World deploy](../../.github/workflows/deploy-v015-world.yml) · [Market deploy](../../.github/workflows/deploy-v015-market.yml) · [Public activation](../../.github/workflows/v015-public-activation.yml) · [Verifier](../../tools/release/verify/check-v015-public.mjs)

The historical Onyx deployment inventory is a manual read-only diagnostic. Transient RPC reads are retried once; unavailable or mismatched proof still fails verification.

GPAS approval alone does not establish live status. Do not automatically resend after an RPC failure or ambiguous broadcast. Never overwrite an old realm.

## Unified Onyx World V0.1.6

Fresh testnet-only World at `growhaven_v0_1_6`, not a migration or new GROW token. The previous V0.1.5.5 World was observed inert on December 14, 2026 and is not activated or modified by this release. V0.1.6 carries the current unified modules and lantern artwork; the assembler retains the audited V0.1.5.5 intermediate inputs. Existing accounts, assets, orders and balances remain in their original immutable realms. V0.1.6 retains the verified historical `grow` dependency; the separate `grow_v0_1_5_5` token needs independent live-source and initialization checks before any integration. Paid pack and conversion gates remain closed. Mainnet and production routing remain unauthorized.

Use [Unified Onyx release](../../.github/workflows/unified-onyx-release.yml). Run mode simulate manually with a successful V0.1.6 signed Unified realm CI ID and explicit GNOT deposit ceiling. No old run ID is accepted if its source differs. The gate compares the tested contract/assembler/signed-test source with current main. Read-only preflight checks the target namespace and historical GROW dependency. Simulation uses the existing protected testnet signer and never broadcasts. Deploy mode requires a successful simulation of the same current commit, explicit approval text DEPLOY growhavenV0.1.6 WORLD FRESH, a reviewed deposit ceiling and the environment approval. The script refuses an occupied namespace and checks the signed receipt and published source; ambiguous submission is not a reason to retry. A successful deployment is not migration, market initialization, production frontend activation or complete tokenomics approval.

## Vercel

Check the build, applicable CI and deployment SHA at the [production alias](https://growhaven-pi.vercel.app/). A GitHub commit is not deployment proof. Record actual results in [release status](current-status.md).

[Historical benchmarks](legacy/v013-scale-benchmarks.md).

## Mainnet release gate

Gnome Tavern requires mainnet by December 18, 2026, 01:00 UTC under the December 11 update. Growhaven's maintainer has deferred Gno mainnet pending funding, technical support and independent security review; see [maintainer feedback](../review.md#developer-feedback-on-mandatory-mainnet-deployment). The checklist below is conditional future guidance, not an active deployment plan. The existing Onyx workflows are not mainnet deployment scripts. Stellar testnet is a separate [proposal](stellar.md).

- Mainnet: `gnoland-1`, RPC `https://rpc.gno.land:443`. Verify current toolchain and dependencies against the [official networks](https://docs.gno.land/resources/gnoland-networks/) and [deployment guide](https://docs.gno.land/builders/deploy-packages).
- Review immutable package paths, target-network dependency source and deployment account. Use the same key as the testnet deployment for hackathon compliance; never export private keys into documentation.
- Simulate the exact target package, verify gas and storage deposit requirements, and obtain separate approval for broadcasting.
- After broadcast, record transaction hash, block, exact package path, source digest, initialized actor/dependencies and confirmed gameplay. Verify gnoweb and actual frontend routing before claiming mainnet support.
- Add the verified gnoweb URL and realm/package path to DoraHacks details. No mainnet deployment is asserted by this checklist.

## Deployment topology and recovery

```mermaid
flowchart LR
  Git[GitHub main] --> FE[Frontend checks and build]
  Git --> SC[Candidate contract tests]
  Git --> API[Backend and API checks]
  FE --> V[Vercel deployment]
  API --> V
  SC --> Sim[Exact-network simulation]
  Sim --> Approval[Explicit broadcast approval]
  Approval --> Chain[Package deployment]
  Chain --> Proof[Activation and source verification]
  Proof --> Route[Separate client integration gate]
```

This diagram shows review dependencies, not an automatic mainnet pipeline. A Vercel READY alias is not blockchain proof. A successful package transaction may remain inert. The 14 December V016 preflight failed because the target was already inert; do not retry an absent-only deployment against it. Preserve old realm data and use only reviewed recovery paths. Mainnet requires target-specific source, dependency, fee and storage simulation; no estimate in the Onyx logs authorizes mainnet spending. Android is a [separate proposed build](android.md).

See [migration and compatibility](migration.md) for old-state obligations, fresh-start policy and recovery. Deployment or frontend rollback does not migrate or reverse blockchain state.
