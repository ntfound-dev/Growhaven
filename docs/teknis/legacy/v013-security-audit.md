# V0.1.3 security and verification checkpoint

## Implemented candidate safeguards
- Referrer immutable and strictly earlier character ID; one registration.
- Terminal production evidence and two distinct completed-order buyers;
  direct parent/child and siblings excluded; no NPC/transfer/escrow noise.
- No arbitrary frontend reward state. Qualification and cosmetic writes
  disabled. Atomic point credit, milestone ownership checks, no Coin/GROW
  payout. Non-transferable cosmetic properties.
- Fresh risk-review approval required for internal qualification, with
  strict sequence and bounded one-day lifetime. Reviewer authority is
  unconfigured and disabled. Invalid decisions reversible before award;
  post-award reversal not implemented.
- Social binding primitive stores keyed HMAC indices only, not raw provider
  subject, emails, OAuth secrets or wallet. Per-provider unique subject and
  character enforced in one Redis MSET within Lua; no exposed API.
  Separate secret, environment namespace and durable storage required.

## Critical release blockers
1. Real provider verification: Google ID token signature/issuer/audience/nonce
   and expiry; Discord OAuth authorization-code exchange and user ID;
   Telegram official signed login validation and freshness. Server-side
   one-time CSRF/state/PKCE where applicable. Establish wallet proof with
   a nonce-bound signature and canonical on-chain CharacterProfile read.
   No credentials or adapters exist yet. The binding primitive assumes
   verified server context and is not an authentication endpoint.
2. Durable Redis deployment, restricted access, privacy retention/deletion
   policy, audited unlink/recovery and HMAC secret rotation. Current binding
   is permanent in candidate; never recycle identities silently. HMAC is
   pseudonymization, not anonymization. Do not store provider subject on chain.
3. Multi-wallet/wash-trading review: two distinct wallets is not two people.
   Fungible stock provenance, collusive indirect graphs, price/volume/delay
   thresholds, same-operator detection, fraud review appeal and reversible
   ranking/reward policy are unresolved. No automatic invalidation after
   payout without an explicit clawback design.
4. Economics: verify each Coin mutation, operational vs personal spending,
   capital and stock accounting, rank rollover/history and ties; ensure
   production hooks count successful completions and not duplicate batches.
5. New realm migration: freeze/export/reconcile old state, NFT/ledger
   identity continuity, old settlement authority and GROW compatibility.
   Cannot preserve old realm NFT ownership merely by copying numbers.
6. Candidate VM compilation and signed transaction tests, frontend ABI and
   mobile/desktop wallet acceptance. No deployment.

## Manual verification
Run `python3 script/prepare-v013-verification.py /tmp/growhaven-v013-check`
using a new directory. It invokes the unsigned generator and copies only
candidate tests to the candidate world. It does not compile, run tests or
broadcast. Use the pinned project Gno toolchain/dependencies for manual VM
tests; no automatic canonical World tests added to frontend CI.

Tests cover 1,000 and 10,000 synthetic ranked players and referral records,
rank/select, falling score, ties, bounded tree height and referral index
integrity. Record actual VM results and gas/storage for signed representative
transactions at each scale (claim, registration, production, settlement,
qualification, leaderboard reads and updates). These source fixtures are not
measured gas/storage benchmarks or real network throughput. Do not enable
review/reward flags or publish until all release blockers are resolved.

## Extended scale and temporary automated CI
Owner requested 1,000 / 10,000 / 100,000 / 1,000,000 players and temporary automatic candidate testing. The rank/referral fixtures insert every synthetic record at each size; rank and referral lookups exhaustively verify up to 10,000, then sample 10,000 evenly spaced positions plus boundary cases. AVL height ceilings 16/20/25/30. Separate jobs exercise each size and index; core job stages only V0.1.3 tests and checks the candidate market. Pinned Gno toolchain and local GROW source, no signing or broadcast. Logs include elapsed time and peak runner RSS (not chain gas or persistent storage). A failed/OOM/timed-out job is a failure, not a pass. The workflow automatically disables itself via GitHub Actions API only after every shard succeeds; if GitHub denies token permissions, disable manually. Failed runs stay enabled for repairs. No canonical legacy SC tests are added. Actual signed gas/storage and full player-state load remain separate release gates.

## First candidate CI failure
Run 48431187372 failed before scale tests: farm had 129 effective fields (limit 128). Grouped all eight V0.1.3 fields in named playerStateV013; legacy source and workload unchanged. Rerun pending.

## Review ekonomi 10 Desember 2026

Lihat [Security & Economy Review](v013-security-economy-review.md) untuk checkpoint source dan temuan E01–E06. Core dan signed gas/roles/market telah memiliki bukti lulus; migrasi, accounting, anti-abuse dan frontend acceptance masih menjadi gate. Bagian checkpoint lama di atas adalah catatan historis, bukan status CI terbaru.
