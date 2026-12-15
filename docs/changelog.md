# Changelog

## December 15, 2026 — software licensing

Restored the MIT license for original software and associated documentation across the repository, including Gno and future Stellar code. Standalone original media and branding have separate terms in [ASSET-LICENSE.md](../ASSET-LICENSE.md). Prior grants and third-party licenses remain unaffected. The previous source-available license is preserved as a historical record. Stellar eligibility and asset-scope confirmation remain pending; no contract, network deployment or grant amount changed.

## December 15, 2026 — technical documentation hierarchy

Placed the active Gno and Stellar documentation under a single docs/technical directory, with separate ecosystem indexes and reviewer guides. Moved shared design and Android proposal into that directory. Retained historical evidence and compatibility paths under docs/teknis to avoid moving old license and benchmark artifacts. Updated known links and removed duplicate active documents. No contract, gameplay, wallet, deployment or workflow changes.

## December 15, 2026 — ecosystem documentation separation

Separated Gno.land and Stellar technical references and reviewer guides. Shared design, Android proposal and historical evidence remain distinct. No contract, wallet, workflow, deployment or license changes.

## December 15, 2026 — technical archive cleanup

Separated current economy and release status from historical V0155 experiments, dated CI checkpoints and visual development notes. Preserved original evidence in the legacy archive, adjusted relative links, and kept the visual-history compatibility page. Separated proposed integrations in the technical index and clarified the deferred Gno mainnet policy. No runtime, contract, test or workflow changes.

## December 15, 2026 — maintainer feedback on mainnet requirement

Added a dated maintainer position to the reviewer guide addressing late eligibility changes, independent developer costs, deployment support, immutable-state risks and security-review gaps. Distinguished the announced GNOT assistance from unverified project-specific receipt and adequacy, and recorded constructive policy requests. No allegations of misconduct, eligibility exemption, deployment, withdrawal or submission action.

## December 15, 2026 — Stellar testnet direction

Recorded the owner's decision to defer Gno mainnet pending funding, support and independent security review; preserved the Gno reviewer guide and added a separate prospective Stellar Full Orbit section and integration plan. Existing-project eligibility and source-available license remain unresolved. No license, runtime, smart contract, deployment or submission changes.

## December 15, 2026 — documentation consistency review

Reviewed the technical documentation entry points, selected relative links/heading anchors, historical versus current candidate wording, local commands against Makefile and recorded invariant count. Corrected stale V015 command references, clarified the dated economy analysis and canonical token boundary, and improved developer navigation. Full checkout was blocked by DNS in the execution environment, so full assembled API inventories, exhaustive repository link validation and visual Mermaid rendering remain unverified. No contract, game, wallet or workflow changes and no rerun of historical benchmarks.

## December 15, 2026 — migration and compatibility

Documented network/realm identity, historical inventory limitations, per-domain reconciliation, allowances, ABI compatibility and proposed recovery/cutover gates. No new chain reads, runtime changes, migration or deployment.

## December 15, 2026 — developer integration guide

Added source-reviewed RPC, wallet connection, typed amount, manual gameplay, pending recovery, settlement and delegated-signing examples. Documented private SDK and release boundaries. No runtime, contract, wallet, workflow or deployment changes; examples not executed against a live wallet.

## December 15, 2026 — API inventory tooling

Added a manifest-checked exported-function scanner and release-specific generation guide. Synthetic scanner fixtures verified; full assembled inventory snapshots remain unverified because a full checkout was unavailable. No game runtime, smart contract, wallet, deployment or CI changes.

## December 15, 2026 — module verification reference

Added per-module invariant identifiers, source and historical test traceability, rejection and accounting expectations, and open release gates. Reviewed the existing unified signed-run log; no new tests, runtime changes or deployment.

## December 15, 2026 — storage and performance reference

Documented private state, primary and secondary indexes, order-statistic AVL, referral and market pagination, reward retention and storage invariants. Consolidated historical measured gas/storage and index capacity with V016 simulation and explicit limits. No smart contract, tests, workflow, wallet or deployment changes.

## December 14, 2026 — engineering documentation

Follow-up source review: documented the four profession production transitions, GROW listing and escrow order lifecycle, V016 catalog v2 and lamp NFT, daily NPC request and social HTTP operations. Corrected remaining historical staking wording and marked dated checkpoints. No execution or economic policy changed.

Expanded the system architecture, backend/API reference, security model and invariants, transaction lifecycle, release boundaries and Android proposal. Added source-checked function contracts for identity, starter, packs, original GROW, staking, rewards and conversion; corrected deferred staking allocation documentation. Updated V016 evidence and reviewer links; no runtime, contract, wallet or workflow changes. See [technical documentation](teknis/README.md).

## December 12, 2026

| Commit | Change |
| --- | --- |
| [b4d5b1d](https://github.com/ntfound-dev/Growhaven/commit/b4d5b1d95eb2668f3ff8ddb89c0f7855f2a1d48e) | Prepare Google, Telegram, Discord and X binding and one-time OAuth state; linking remains disabled. |
| [fef124a](https://github.com/ntfound-dev/Growhaven/commit/fef124a3cf985d2b95228306e51ec590916b182b) | Add Redis integration coverage for chat, room overflow and estate permissions. |
| [f07b276](https://github.com/ntfound-dev/Growhaven/commit/f07b276f68192ae798cd1b940abbbfdd1631c0c3) | Add anonymous local chat and signed room assignment with shared oval speech bubbles. |
| [7e89a99](https://github.com/ntfound-dev/Growhaven/commit/7e89a998873319d6f4bb0d7fd60f8a48494fcb31) | Keep the village map within the visible viewport and clear of navigation controls. |
| [bec7753](https://github.com/ntfound-dev/Growhaven/commit/bec7753554549a26ae87b247727ea0363b417ec9) | Select 10, 20, 30 or 60-minute auto-sign grants; use actual duration for countdown progress. |
| [77d3127](https://github.com/ntfound-dev/Growhaven/commit/77d312776249ae5e69cc576d930afef71339ac04) | Detect Adena network and request explicit Onyx switch. |
| [0f987d1](https://github.com/ntfound-dev/Growhaven/commit/0f987d142457ee89092bd0be0f03e568bf05a30a) | Remove redundant wallet help from game entry. |
| [9a9eb52](https://github.com/ntfound-dev/Growhaven/commit/9a9eb5217bd20874fcfb0f3c5b834313ac6f1a7f) | Unify entry loading and wallet recovery; keep diagnostics in console. |

No smart contract changes in these updates. [Verification](teknis/current-status.md) · [Wallet documentation](teknis/wallet-autosign.md).

## Earlier changes

- Resolve the installed Three.js module from browser acceptance tests without directory-depth assumptions; restore the legacy regression launcher inside the onboarding container.

- Group development scripts, release tools and standalone tests under tools; preserve independent test suites and make million-entry benchmarks manual.

- Group test suites by frontend, backend, API and contracts; move browser and Gno test runners and standalone benchmarks under tests. Organize development and release tools, preserve manual contract gates and separate automatic CI workflows.

- Remove retired launcher and diagnostic page implementations from app; retain historical regression fixtures outside the production frontend and generate redirects for old URLs.

- Audit frontend after modularization: restore catalog imports and confirmed-board cleanup, break shop dependency cycles, remove unused import members, and enforce undefined-identifier and circular-import checks.

- Extract marketplace routing, older trade forms, livestock and land purchase panels, station command hints and home recovery presentation. The existing session remains the only transaction coordinator.

- Separate farmland, ranch preview, cafe and workshop panels, including current-world pantry and pickup controls, while sharing production and wallet state.

- Extract farm character rig, work props, walking motion and camera updates; preserve the scene lifecycle and gameplay state.

- Extract farm cottage, pond and shop scene construction from the main farm controller while preserving geometry and collision.

- Extract farmer crop meshes, village minimap rendering and journal inventory/needs presentation from the scene and panel controllers.

- Extract village session state, wallet feedback, journal model, terrain, primitive meshes and village movement into dedicated modules; preserve the existing module exports.

- Audit frontend references, correct the connected Quest Board fixture, remove unused catalog controller and consolidate duplicate account icons. Document module responsibilities.

- Group the four profession modules under app/professions/.

- Organize frontend modules by profession, scene, UI and styles; preserve public page URLs and wallet behavior.

- Rename the frontend source directory to `app`; preserve redirects for existing `/gno3d/` links. No contract changes.

## December 11, 2026

| Commit | Change |
| --- | --- |
| [56a10d0](https://github.com/ntfound-dev/Growhaven/commit/56a10d0efbe27bd3112592a87e0b7e3fd71955b1) | Organize Gno source under its own chain directory |
| [27a8343](https://github.com/ntfound-dev/Growhaven/commit/27a83439c6b037efcf18acc1e997a735d1b5b6b3) | Replace version directories with active feature modules |
| [bd0f57b](https://github.com/ntfound-dev/Growhaven/commit/bd0f57bf6ce7bcd29bf418e9136cbeac9a0f98e7) | Consolidate earlier realm packages under contracts/legacy (historical path) without changing Gno source |
| [a80f3e4](https://github.com/ntfound-dev/Growhaven/commit/a80f3e4344cadc7729a6a7e3b733252e9865f00c) | English documentation |
| [715e21c](https://github.com/ntfound-dev/Growhaven/commit/715e21c7298ba2629f87b06e6da15f7a3d8768f0) | Reorganize documentation and preserve legacy archive |
| [c4ba9bf](https://github.com/ntfound-dev/Growhaven/commit/c4ba9bf64a6517ccc15800245951a158bb05f9fa) | Forge placement and static decoration instancing |
| [9038ed2](https://github.com/ntfound-dev/Growhaven/commit/9038ed2671b38516909a0d93d0c934fcc1ffb79a) | Access audit and vegetation clearance |
| [40cca04](https://github.com/ntfound-dev/Growhaven/commit/40cca0439d6c65d678c78b0c3e04613b7605ef0b) | Shared decoration in read-only visits |
| [874fea7](https://github.com/ntfound-dev/Growhaven/commit/874fea7084b357208b2141d1ea3db0c23b92c325) | Pantry, warehouse, pickup and garden seats |
| [955bf1d](https://github.com/ntfound-dev/Growhaven/commit/955bf1d714860d8d64eb6ae08920c892d5a11cd2) | Syntax fix, minimap and sawmill |
| [c7a99c8](https://github.com/ntfound-dev/Growhaven/commit/c7a99c8e8b42e365ec7f42af00e6a2968c29e303) | Separate drink, plank and iron production areas |
| [0a63466](https://github.com/ntfound-dev/Growhaven/commit/0a63466ea9680ba92db13f390ed5f55a4eb87600) | Water and timber gathering |
| [4ba318d](https://github.com/ntfound-dev/Growhaven/commit/4ba318d5383fa798d6045d19df227453c93ff2af) | Chef and Craftsman outdoor scenery |
| [11b1917](https://github.com/ntfound-dev/Growhaven/commit/11b1917b2659aa5aeef06e6015cc8d01a317fde8) | Adena session receipt recovery |
| [e0edd8d](https://github.com/ntfound-dev/Growhaven/commit/e0edd8dd363d232aad862bf6f3b28105efec481b) | Candidate Coin NFT listing preflight |

[Verification and release status](teknis/current-status.md) · [Previous changelog](teknis/legacy/changelog.md)
