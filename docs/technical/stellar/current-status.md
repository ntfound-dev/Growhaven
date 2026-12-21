# Stellar Testnet release status

## Current release — Protocol 30 (December 21, 2026)

All nine development contracts now use SDK 30.0.0 with the pinned local OpenZeppelin 0.8 port (not independently audited). [CI #10](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008) passed native and cross-language authorization regression, all nine builds and live network size preflight. Five fresh gameplay contracts were [deployed and verified](https://github.com/ntfound-dev/Growhaven/actions/runs/50720407858). [Signed trade smoke](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) passed 26 transactions and 83 assertions, ledgers 6359991–6360032, total charged 106,462,841 stroops (10.6462841 Testnet XLM). This is a separate world, not an in-place upgrade or a migration of old players.

| Module | Current Testnet contract | WASM (bytes) |
|---|---|---:|
| world | [CATC74L36BCGYLDN3RKKD4RKAMTWMDGXU2WS2LMY2J5MDFJE62Z55PA7](https://stellar.expert/explorer/testnet/contract/CATC74L36BCGYLDN3RKKD4RKAMTWMDGXU2WS2LMY2J5MDFJE62Z55PA7) | 127137 |
| rules | [CCJ7Z7EPGP5CPURXM3RJENRPVTNBJH5CCD3RX5LGXLMMZIKBYJU2WGTR](https://stellar.expert/explorer/testnet/contract/CCJ7Z7EPGP5CPURXM3RJENRPVTNBJH5CCD3RX5LGXLMMZIKBYJU2WGTR) | 31121 |
| ranking | [CB3TUDQCEECKBTQ2BHJ5E2ONETIWVWX3YIE5MWMPE3XSKCC7OH2ICTJT](https://stellar.expert/explorer/testnet/contract/CB3TUDQCEECKBTQ2BHJ5E2ONETIWVWX3YIE5MWMPE3XSKCC7OH2ICTJT) | 9178 |
| settlement | [CBZA7D7LUJYNZM7FOYP6LZ5HMK7STAA5GJABHEQITWZ3D7FUUCUKH6A6](https://stellar.expert/explorer/testnet/contract/CBZA7D7LUJYNZM7FOYP6LZ5HMK7STAA5GJABHEQITWZ3D7FUUCUKH6A6) | 12413 |
| commerce | [CB2SA4FQI6I3WKOHYFR5SHYSEZFB6YQ3NZ2NL5TCIRQ4I7ZMZ6VNDEJ5](https://stellar.expert/explorer/testnet/contract/CB2SA4FQI6I3WKOHYFR5SHYSEZFB6YQ3NZ2NL5TCIRQ4I7ZMZ6VNDEJ5) | 10523 |

The Stellar frontend configuration now targets these contracts; browser CI and production alias verification are pending for this change. Existing Onyx progress remains unaffected. Prior Stellar characters, Coin, NFTs and pending journals are not copied or erased; this is a fresh Testnet world. TGROW is not deployed, settlement and review remain disabled. Session Account and Policy source now bind the new World, requiring a fresh build and independent deployment proof. Legacy grant-reader hashes are not promoted; live session provisioning and sponsor remain blocked. Manual wallet approval remains required. No mainnet or bridge.

## Historical SDK 26 release (December 17)

Updated December 17, 2026 (UTC+8). This document distinguishes deployed contract evidence, signed Testnet transactions, simulated browser acceptance, and public hosting. A production web deployment is not a Stellar mainnet deployment.

## Release evidence

| Component | Verified result | Evidence |
|---|---|---|
| Rust contracts | 54 native tests passed; six optimized WASM artifacts | [Build 49786301313](https://github.com/ntfound-dev/Growhaven/actions/runs/49786301313) |
| Population benchmark | 1,000 and 10,000 complete checkpoints; 70,200 enrollments before timeout | [Benchmark report](benchmarks.md) |
| Core deployment | Five contracts deployed; reciprocal bindings verified | [Deployment 49802669796](https://github.com/ntfound-dev/Growhaven/actions/runs/49802669796) |
| Signed gameplay | 19 successful transactions, 53 assertions | [Smoke 49925789707](https://github.com/ntfound-dev/Growhaven/actions/runs/49925789707) |
| Wallet / frontend | 69 enabled and 9 disabled World commands; SDK and Chromium fixtures pass | [Transport](https://github.com/ntfound-dev/Growhaven/actions/runs/49996287176), [Frontend](https://github.com/ntfound-dev/Growhaven/actions/runs/49996287142), [Browser wallet](https://github.com/ntfound-dev/Growhaven/actions/runs/49996286900) |
| Latest Stellar core CI | Passed | [Run 49996287083](https://github.com/ntfound-dev/Growhaven/actions/runs/49996287083) |
| Moderation baseline | All six triggered workflows passed | [Commit a7f64dd](https://github.com/ntfound-dev/Growhaven/commit/a7f64dd7b3a328590df9a53254c104cd4f8d3e77) |
| Public hosting | READY; public alias verified on commit 24d9bc2 | [Play](https://growhaven-pi.vercel.app/app/stellar.html), [Deployment](https://vercel.com/frendicahyow-1676s-projects/growhaven/dpl_HXKwar9a5tfxBt7NYfoPHmqyESfu) |
| TGROW / settlement | TGROW not deployed; settlement and review disabled | [Deployment guide](deploy-testnet.md#tgrow-separate-deployment) |
| Automatic signing | Not available; manual approval required | [Session authorization design](session-authorization.md) |
| Mainnet / bridge / external audit | Not approved or verified | [Contract audit](../../../contracts/stellar/AUDIT.md) |

The release candidate's previous transport failure was corrected and retested in commit [24d9bc2](https://github.com/ntfound-dev/Growhaven/commit/24d9bc2d564f6e2c78157e1ab26da45445fbf56f). The previous general Browser run was cancelled, not counted as a pass; its last complete passing baseline is a7f64dd. The newest change triggered four Stellar workflows, all successful. Production alias confirmation does not establish physical-wallet compatibility.

## Contract addresses

Network: Stellar Testnet. RPC: https://soroban-testnet.stellar.org. Passphrase: `Test SDF Network ; September 2015`. Core deployment completed December 16, 2026 at 13:02 UTC (21:02 UTC+8). WASM source: [2199327](https://github.com/ntfound-dev/Growhaven/commit/21993273ef4bde495e46e8588d58aa6e9976dbdf). Settlement and Review are Disabled.

| Module | Contract ID / explorer | WASM (B) |
|---|---|---:|
| World | [CBPSKUQ5R3MPG237LJL3WPV3H4GGVF3GABUXYA65JJKU6XG7TJSTPO7D](https://lab.stellar.org/r/testnet/contract/CBPSKUQ5R3MPG237LJL3WPV3H4GGVF3GABUXYA65JJKU6XG7TJSTPO7D) | 128981 |
| Rules | [CBO3F2D7B4B6PXYT332JC7LZT7GG77TG3LUI55J2QDMBLXSLSTOSJGM5](https://lab.stellar.org/r/testnet/contract/CBO3F2D7B4B6PXYT332JC7LZT7GG77TG3LUI55J2QDMBLXSLSTOSJGM5) | 32178 |
| Ranking | [CDREK5NKXEZ2KB25OX3DIKKUNQHMYRTJ67YKCCUW5E2HAU5TJWPR5TZI](https://lab.stellar.org/r/testnet/contract/CDREK5NKXEZ2KB25OX3DIKKUNQHMYRTJ67YKCCUW5E2HAU5TJWPR5TZI) | 9380 |
| Settlement | [CAH5OJEBEAMNFRQOAVKTHFRAHMIHMUG7OGFZZJM5M22MVBNGRCPI5K2O](https://lab.stellar.org/r/testnet/contract/CAH5OJEBEAMNFRQOAVKTHFRAHMIHMUG7OGFZZJM5M22MVBNGRCPI5K2O) | 12603 |
| Commerce | [CA5FJNEBTBKUSK567WWWI2FF6GVR753QEB3NRZEA2N2R33AFVB5JTYZQ](https://lab.stellar.org/r/testnet/contract/CA5FJNEBTBKUSK567WWWI2FF6GVR753QEB3NRZEA2N2R33AFVB5JTYZQ) | 10883 |
| TGROW | Not deployed; do not use the predicted manifest address | 36979 |

[World deployment transaction](https://stellar.expert/explorer/testnet/tx/4a737d201b2e3d7dd7c34e64303def84cf4a20c70fd7781d16ea452dd1255d95). The public deployment artifact is `stellar-testnet-core-manifest`. Core deployer keys were disposable and not retained. Testnet resets and storage archival can affect availability. Recheck network and contract bindings before use; never automatically redeploy. Gno Onyx V0.1.3 remains independent.

## Integrated gameplay

All four permanent professions have a starter flow, a real 3D scene, analog movement, navigation, role-specific facility panels and HUDs. The client includes homes, warehouses, kitchen/workshop interiors, compact apiary models, production props and receipt-driven animations. The warehouse projects confirmed inventory, reservations, capacity and owned tools; it does not introduce a separate inventory ledger. The compact apiary model displays up to six hives; panels can represent additional owned NFTs. Visual and gameplay parity with Onyx is not complete.

The handbook is a local guide and never creates transactions or grants rewards. Wardrobe reads World::wardrobe separately, validates ownership and equipped slots, and maps the six cosmetic categories to the shared avatar rig. Equip, unequip and reset use the same manual transport. No cosmetic mint, local ownership or TGROW purchase is implied.

## Wallet safety

The transport uses explicit Testnet identity checks, typed ScVal encoding, simulation, fee consent, envelope hash and signer validation, and a pending transaction journal scoped to account and World. Web Locks guard submit and receipt across tabs; unsupported browsers fail closed. Missing or additional Soroban authorization is rejected by the current classic-account transport.

A NOT_FOUND receipt cannot by itself justify clearing a pending journal. Expiry recovery requires retained coverage of the entire possible inclusion interval and ledger time past the envelope deadline. Incomplete history, legacy journal entries and archival remain pending for review. The client never automatically resubmits a write. See [wallet guide](wallet.md).

## Marketplace and NFT metadata

Recent discovery reads Commerce market_changed events over at most 720 ledgers, three pages of up to 50 events and 12 record lookups. Events are hints, not settlement authority. The current release additionally browses live persistent storage by descending ID, 12 IDs per page, using MarketOrderCount, MarketBarterCount and AssetSequence. This is bounded live-state pagination, not a durable historical index. Missing entries may be uninitialized or archived. Each trade is re-inspected and simulated before approval. Three explicit expiry operations are available; direct NFT transfer UI remains outside the tested path.

The December 17 read-only RPC smoke passed at ledger 6293392:

| Storage | Observed result |
|---|---|
| MarketOrderCount | 1; the record was readable and not Open/Accepted |
| AssetSequence | 21; 12 + 9 IDs scanned, no live listing found |
| MarketBarterCount | Entry unavailable; not assumed to be zero |

No transaction was sent in this smoke. Active NFT/barter listings were not verified on the live network; fixtures exercise these paths. The SDK v17 migration now uses union type/value, struct fields and enum singleton properties, with XDR round-trip tests. See the [SDK migration guide](https://github.com/stellar/js-stellar-sdk/blob/v17.5.0/docs/migration/xdr-migration.md).

NFT inspection reads AssetInfo, SEP-50 owner_of and listing separately. A seller/owner mismatch suppresses trading actions. Class artwork and exportable JSON cover Character, Property, Tool, Animal, Colony, Hive, Cosmetic, Fence and Lamp. They are display metadata, not a registered permanent metadata URI. The collection URI remains empty. A transferable class does not guarantee that an equipped or occupied asset can be transferred.

## Multiplayer and chat

Opt-in presence uses atomic Redis updates, a random visitor token, coarse scene coordinates, 5-second heartbeats and isolated Testnet profession/Village namespaces. Rooms support up to 40 visitors. Public Village has the same layout for all four professions, with Market Hall, Orders & Barter, NFT facilities, Quest Board and a return portal. Production panels are hidden in Village as a presentation boundary, not a geographic smart-contract authorization rule. Remote avatars have no collision or gameplay authority. Live production Redis and two physical clients have not yet been verified together.

Chat uses SEP-53 key proofs with Ed25519 StrKey checksum validation, a 180-second one-use challenge bound to origin, room and visitor token, and a 900-second session. A key proof is not proof of multisig control or a registered player name. Messages are limited to 72 characters and use a public-key fingerprint. Chat grants no spending permission. The preview-only reporting system uses HMAC evidence valid for 120 seconds, a bounded queue of 1,000 reports per day with seven-day retention, operator-only review, and 10/60/1,440-minute fingerprint mutes. Gno moderation is isolated. Production chat remains disabled even if the enable flag is set. See [multiplayer guide](multiplayer.md).

## Remaining release gates

Physical Varial tests on mobile and desktop, physical Adena regression, physical-wallet order delivery/barter/NFT settlement, active listing discovery against RPC, production presence acceptance, archival/recovery, permanent NFT metadata URI, smart-account session authorization, TGROW deployment and independent security review remain open. No mainnet release or bridge is implied. Population benchmarks remain manual.

## Extended trade verification

[Run 50003819383](https://github.com/ntfound-dev/Growhaven/actions/runs/50003819383) passed 26 signed Testnet transactions and 83 assertions, including cross-account order delivery, barter and NFT settlement. Total fee 6.6201061 Testnet XLM. See [receipts](testnet-verification.md#extended-trade-acceptance-verified). Rejections were simulated; no physical wallets or redeployment. The isolated [session policy lab](../../../labs/stellar-session-policy) now implements a narrow recovery-only OZ Policy candidate. CI remains unverified at this commit. Auto-sign is still disabled.

## Protocol 30 migration checkpoint — December 21, 2026

This is a separate compatibility candidate, not a change to the deployed contracts or the release workspace pins. [SDK 28 / published OpenZeppelin 0.8 baseline](https://github.com/ntfound-dev/Growhaven/actions/runs/50697608788) and [SDK 30 candidate](https://github.com/ntfound-dev/Growhaven/actions/runs/50699004079) both passed 54 core and 4 session native tests (one long-running benchmark ignored), and built all nine WASM artifacts with Stellar CLI 30.0.1. The SDK 30 candidate uses Host 30.0.1 and a local dependency-only port of [OpenZeppelin v0.8.0](https://github.com/OpenZeppelin/stellar-contracts/commit/ddc327eb92d63709436da3a8455f641c2d5476c5), not an independently audited or published SDK 30 release of that library. World is 127,137 bytes (3,935 bytes below the 128 KiB local screen).

### Migration audit findings and release gates

| Area | Finding / required action |
| --- | --- |
| GROW supply | OZ 0.8 moves total supply from instance to persistent storage and makes it opt-in. Candidate uses `Compose<(TotalSupply,)>`, supply-aware issuance and burn. Existing state cannot be assumed compatible; upstream provides an explicit `migrate_total_supply` path. TGROW is not deployed in the current public manifest. No in-place upgrade or balance migration is authorized. |
| NFT ownership | OZ 0.8 changes mint to sequential allocation by default. Candidate retains Growhaven's own ID sequence via `mint_with_id` and checks existing ownership before minting. Native regression passed; verify old and new NFT owner/balance/approval storage, listing and productive-state invariants on a fresh Testnet deployment before any compatibility claim. |
| Smart accounts | OZ 0.8 signs the canonical XDR of `AuthDigestPreimage { account, signature_payload, context_rule_ids }`; the former payload concatenation is not compatible. Delegated signers authorize that structured preimage, too. Native signed host test passed; physical wallet and owner delegation on the new candidate have not been proven. |
| Smart account storage | Upstream 0.7.3 and 0.8.0 use the same named rule/signer/policy storage key variants in the inspected source; this alone does not establish byte-level storage or authorization compatibility. Existing browser grant readers pin the earlier WASM hashes. Keep their trust boundary; validate the new candidate separately. |
| ABI | Source changes preserve the intended World command routes and GROW total_supply entry point. A complete generated contract-spec diff and event compatibility review are still required. |
| Deployment | No updated core, session, or token deployment; no production Auto-sign, migration of existing player identity, or mainnet release. |

[Cross-language CI #6](https://github.com/ntfound-dev/Growhaven/actions/runs/50704079354) adds a canonical Rust digest vector, isolated JavaScript signer and Python sponsor/codec adaptations, negative account/rule/legacy-digest checks, and existing offline sponsor regression tests. Both jobs passed (including all nine WASM builds). It does not replace the currently deployed authorization format, change code hashes in the release manifest, or sign network transactions. A complete ABI/storage audit, delegated-owner authorization and grant-reader compatibility, signed Testnet receipt verification and independent security review remain release gates.

## Current development policy: SDK 30 only

The active compatibility pipeline now targets Stellar CLI 30.0.1, Soroban SDK 30.0.0, Host 30.0.1, and the pinned local OpenZeppelin 0.8 dependency port. Automatic SDK 28 candidate selection and SDK 26 comparison builds have been removed. The two SDK 26 release build workflows are manual-only for existing deployment support. New CI exports the nine candidate WASMs and their XDR specs, checks command routes, native regression, cross-language authorization, sponsor tests and reports Testnet resource limits. A long-running scale benchmark remains ignored by default.

The candidate still applies migration patches to a disposable source copy. The currently deployed Testnet addresses, release workspace and deployed account's trust boundary are not removed or replaced. Source promotion and a fresh, verified Testnet deployment remain separate tasks; no automatic activation, migration of existing state or mainnet deployment is authorized. Existing signed release proofs remain historical evidence, not current SDK 30 deployment evidence.

## Protocol 30 session authorization proof (December 21)

[Session World Testnet Proof #4](https://github.com/ntfound-dev/Growhaven/actions/runs/50723652179) completed on the new World. All three session artifacts were deployed with exact reviewed hashes, and the disposable owner enrolled a character, claimed Farmer and planted wheat using OZ 0.8 delegated authorization. The JavaScript signer and internal sponsor API confirmed a recovery transaction; wrong-key, replay and revoked-grant simulations were rejected. The session was revoked before the proof ended. This is a lab account, not a reusable public wallet.

| Lab contract | Testnet address |
|---|---|
| Account | CCR4SFU6AAFALBRVCGUQETXQZOX2ZJNATVJL7MIKKNE6JEAOCT7QXF7P |
| Policy | CBVK7KRPMKG3XJ6LZIA3X5QYI5L22ZVHYJIVHZCGOE5JZMPZV57SCGPB |
| Verifier | CDNR7CO6TTY7MAFPBVDLYXMHNEB4OPNZLP27ICBTDLZEMUAF7ZBBOMI7 |

The next source increment integrates the pinned Smart Account Kit 0.11.1 low-level `computeEntryAuthDigest` helper in the isolated JS lab and checks its output against the existing OZ 0.8 XDR calculation before releasing any signature. Tests cover Rest, Sleep, Drink and fail-closed digest disagreement. The kit is not an independent audit and its general account lifecycle is not compatible with the restricted Growhaven wrapper without additional work. This change requires new CI verification; the previous live proof did not use the kit. OpenZeppelin Relayer is not deployed; the internal sponsor remains the verified baseline. Live public provisioning, production Auto-sign and physical Varial owner authorization remain disabled or unverified.

Upstream: [Smart Account Kit](https://github.com/stellar/smart-account-kit), [OpenZeppelin Stellar Relayer](https://docs.openzeppelin.com/relayer/stellar). The lab only uses the kit's digest helper; it never uses the shared deterministic deployer or exposes general rule management.

### OpenZeppelin Relayer integration checkpoint

The operator-only sponsor engine now supports the OpenZeppelin Relayer `POST /api/v1/relayers/{id}/sign-transaction` endpoint, using a private loopback connection, an exact unsigned XDR body and server-held API token. It retains the existing enforced simulation, durable maximum-fee reservation, one pending source gate and RPC receipt reconciliation. The returned regular envelope must match the reserved transaction body byte-for-byte and contain exactly one valid sponsor signature; fee bumps, changed bodies, redirects and automatic signing retries are rejected. Use a public-only Keypair for the engine when supplying the remote signer. This is not the Channels fee-bump path. Offline fixtures are included; no real Relayer service or public sponsor is configured or proven yet. The internal sponsor remains the verified baseline. See [Relayer Stellar docs](https://docs.openzeppelin.com/relayer/stellar) and [sign-transaction API](https://docs.openzeppelin.com/relayer/api/signtransaction).

The operator-only `--relayer-proof` path is now wired into the existing signed World/session proof. It requires an explicit private loopback Relayer identity and funded Testnet sponsor, checks both before any deployment, never loads a sponsor private key in the remote path and never falls back to the internal signer. A complete report sets `oz_relayer_verified` only after the recovery and revocation checks. The [operator instructions](../../../labs/stellar-session-policy/relayer/README.md) and example config are available; an actual running service and live proof are still required.

## Verified OpenZeppelin Relayer proof — December 21

[Relayer Proof #3](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) passed using the official v1.10.0 image and private Redis in a disposable runner. The pinned Smart Account Kit helper participated in actual JS signing; the remote Relayer signed the exact sponsor envelope after durable fee reservation. The Testnet recovery receipt succeeded and player state changed. Wrong-key, replay and revoked-grant simulations were rejected; the owner revoked the session. No persistent service or public sponsorship was created. This supersedes earlier unverified integration checkpoints. The lab uses sign-only, not Channels fee-bump. Physical Varial and general gameplay session permissions remain unverified. Public Auto-sign is disabled.

TGROW is now undergoing a separate disposable two-authority deployment proof. Any resulting address is test evidence only, not an active economy token: the ephemeral controller and registrar are discarded and no conversion, grants, public distribution, or frontend activation is authorized.

### TGROW constructor proof checkpoint

[Constructor Proof #3](https://github.com/ntfound-dev/Growhaven/actions/runs/50740437868) passed non-root authorization recording, registrar signing and enforced simulation, submitted the constructor successfully, and reached post-deployment verification. The subsequent CLI balance read failed because the OZ 0.8 ABI uses `account`, not `id`. The existing contract is `CDVITAKXKKIAYYXULOO6RBQY327VUQFWGDXRUKDMGMPUBD6LNQ7S5PUD`. A separate read-only workflow verifies the preserved deployment receipt, code hash, authorities, reserve, supply and metadata without new funding or deployment. Final readback is pending. The instance remains a disposable proof with no retained distribution authorities and must never be activated as the player currency.
