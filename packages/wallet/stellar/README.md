# Stellar wallet transport

Current production client uses JS SDK 17.5.0 and Varial 7.0.0, pinned Protocol 30 World and five core IDs in networks.mjs. No TGROW, settlement or review activation. Production READY on fa5520f. [Transport #32](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054429), [Browser #25](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054442), [Frontend #40](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054360) passed fixture tests, not physical acceptance. 69 enabled / 9 disabled logical routes. Manual approval, typed ScVal, simulation, envelope validation, fee consent, receipt reconciliation and Web Locks. Same-origin owner/world lock is not cross-device/world coordination. Preserve old pending journals; never auto-retry. Isolated session signer, reader, lifecycle, panel and recovery client verified via [Kit/Relayer proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358), not mounted in public gameplay. See [release](../../../docs/technical/stellar/current-status.md).

---

## Historical engineering record — not current instructions


Tahap integrasi terpisah, belum dipasang pada AppKit/scene produksi. Testnet deployment IDs berasal dari CI 49802669796 dan smoke 49925789707. `networks.mjs` tidak berisi alamat TGROW karena token belum deployed.

- `codec.mjs`: tipe ScVal eksplisit, enum Rust sebagai vector Symbol, integer presisi, read allowlist, blokir fitur yang belum aktif.
- `transport.mjs`: SDK dependency injection dan provider SEP-43, verifikasi wallet/network RPC, simulasi, persetujuan batas fee, tanda tangan envelope, cek hash/signature, journal scoped sebelum broadcast, receipt SUCCESS/FAILED. Tidak melakukan retry otomatis, signing key lokal, auto-sign, fee bump atau multi-party authorization.
- `commands.mjs` dan `routes.mjs`: 78 opcode dan logical routing.

CI khusus menguji dengan SDK JS 17.5.0 di direktori sementara, bukan bundle Gno. Dependency produksi belum dipasang; transitive lockfile dan browser wallet acceptance diperlukan sebelum enable. Storage journal belum memiliki lock lintas tab atau recovery ketika receipt sudah di luar retention RPC. Jangan menghapus pending secara otomatis; periksa explorer. Read API hanya subset, mapping Player ke UI dan integrasi wallet/scene berikutnya. Tidak ada klaim bahwa frontend Stellar bisa dimainkan. Tidak ada perubahan Gno atau deployment.

Lihat [dokumentasi Stellar](../../../docs/technical/stellar/README.md).

## Browser acceptance

Transport SDK regression [49941383174](https://github.com/ntfound-dev/Growhaven/actions/runs/49941383174) lulus 69 route aktif dan sembilan route diblokir. `browser-entry.mjs` menghubungkan transport dengan API Varial (sebelumnya Freighter), memakai SDK 7.0.0 dan Stellar SDK 17.5.0. Referensi: https://github.com/stellar/freighter-developer-docs/blob/main/extension/installation.md. Workflow browser terpisah membuat bundle dengan esbuild, Chromium desktop dan viewport mobile; provider serta RPC fixture, bukan physical wallet atau live signing. Belum masuk build produksi atau menu utama, belum ada auto-sign. Hasil CI browser belum terverifikasi saat penambahan ini.

## Frontend integration (Testnet workbench)

Browser transport fixture gate [49947534619](https://github.com/ntfound-dev/Growhaven/actions/runs/49947534619) passed desktop and mobile 18/18. The main menu now gains a network chooser in `npm run build -- --stellar`. The separate `app/stellar.html` entry uses actual Stellar Player reads, create/start, basic production for all four professions, inventory, order post/cancel, explicit fee approval and receipt recovery. No local progress or Gno fallbacks. The verified initial dependency lock is committed only after the new frontend fixture gate passes; Vercel enables the Stellar build when that lock is present. Real wallet/RPC and production deployment must still be verified. This workbench is not the full 3D scene, does not enable TGROW or auto-sign, and is intentionally labeled accordingly. Benchmark population workflow is manual only.

### Estate and facility catalog
The Stellar entry now includes a separately mounted lightweight interactive 3D estate using shared avatar/mesh builders, keyboard and analog controls. It is not a port of the entire Onyx map or its multiplayer system. Facilities expose typed World commands via the reviewed catalog; ABI coverage is tested against commandRoutes, with nine unavailable TGROW/referral operations excluded. Read routes include recipes, daily requests, NPC quotes, NFT listings, ranks, referral and wardrobe. RPC simulation and explicit approval remain required. Full scene/animation parity, physical-wallet acceptance and individual live contract-flow verification remain outstanding.

Stellar estate now reuses the Onyx café/workshop props in cutaway lots, and shared articulated cow/hen builders in compact pens. A confirmed transaction matching the in-memory submitted hash selects a presentation-only work cue; a recovered receipt without original arguments never invents a specific action. The full Onyx interior navigation and all animal expansion visuals are not yet ported.

Apiary view reads reciprocal hive/colony ownership, water, health and readiness directly from confirmed Player.apiary. The shared bee model renders only the first six owned hives; the panel covers all owned NFTs and uses eligible ID selectors. Chain simulation remains authoritative for all actions. Browser tests use a wallet/RPC fixture; live wallet testing of bee transactions remains outstanding.

Chef's kitchen and Craftsman's workshop now use full-sized rooms, shared furniture collisions and door interaction points. The kitchen consolidates appliance groups into one physical lot, with separate panel routes for each appliance and pantry. Outdoor map routes end at the entrance; the avatar crosses the doorway through movement, not map teleportation. Interior workshop actions still use the typed shared workshop panel.

Receipt-bound work cues now attach shared farm and ranch props to the avatar and use lightweight kitchen/workshop hand props. They are presentation-only; movement or leaving the correct interaction point hides them. Joint poses ease in and out, and the animation never changes ownership, supplies, or network authorization. Full two-hand IK and visual parity remain future work.

### Experimental session signer

The World Testnet proof passed a session-signed recovery with an isolated sponsor. `session-signer.mjs` is a separate browser-side SDK candidate using ephemeral in-memory keys and exact recovery authorization. The caller must supply verified on-chain grant state. It does not connect to Varial or submit transactions; the existing manual transport remains unchanged. Offline SDK checks are pending.

### Read-only grant reader candidate

Wallet Transport #20 passed the isolated JS signer checks. The new reader validates direct Testnet ledger entries and the three reviewed WASM hashes before providing grant state to a future session adapter. It is not exported by the active browser wallet and does not submit transactions. CI pending.
