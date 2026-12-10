# V0.1.2 → V0.1.3 Migration & GROW adoption review
10 Desember 2026 WITA. Source baseline `d4e95825477b3699839b4e6e224f02888dd728ea`. Status: desain dan inventory preflight, bukan migrasi yang telah dijalankan. Tidak ada deploy, transfer, burn, mint, perubahan saldo, atau perubahan kontrak.

## 1. Scope
Network onyx-1. Prefix `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/`. Frontend mendefinisikan World V0.1.2 `growhaven_v0_1_2` dan Market `growhaven_market_v0_1_2`; kandidat baru menggunakan suffix v0_1_3. Token GROW tetap realm `grow` dengan ledger yang sama. Jangan mint ulang supply 100 juta, pindahkan token ke kontrak baru, atau reset saldo token hanya karena game berubah versi. World Full/V0.1 juga diperiksa terpisah; jangan gabungkan balances lintas versi tanpa kebijakan eksplisit.

## 2. Migration matrix
| Domain | Data yang harus dipertahankan | Gate |
|---|---|---|
| Character | wallet, player ID, normalized username, gender, appearance, timestamp/rename cooldown, karakter belum claim | uniqueness, count, identity mapping; referral legacy tidak boleh diisi retroaktif tanpa policy |
| Coin | spendable, locked, issued/spent totals, escrow, reserved stock, quotas, cashflows | konservasi issued-spent = total saldo + escrow yang sesuai; tidak copy saldo yang masih bisa dipakai pada ekonomi yang terhubung |
| Inventory & production | seluruh stock termasuk reserved/locked, lahan, tanah, crop timers, weather/care, job Chef/Craftsman, ranch feed/breeding, kebutuhan dan cooldown | no truncation, no free mint, no reset cooldown; preserve active jobs or settle safely |
| Property | starter title, expansion, fasilitas, hive, fence stock/installed | V0.1.2 base 6 plots vs V0.1.3 base 1 plot; pertahankan crop yang aktif pada plot lama; mapping slot dan kompensasi hak lama perlu persetujuan |
| NFT | GH_ASSET, GH_TOOL, GH_PROPERTY, GH_VEHICLE; owner, kind, durability, metadata, nonces, active listing, operators | identitas = realm + collection + ID; copy angka bukan transfer NFT; jangan membuat klaim ganda |
| Fence | fungible stock dan placed slot lama | satu mapping entitlement per unit, cap 24 owned/12 installed; overflow tidak boleh hilang atau dimint dua kali |
| Equipment | typed tool IDs, uses, listing/repair nonce, role | equip baru sesuai role, ownership dan listing; jangan restore operator lama tanpa consent |
| Marketplace | Coin order/barter, GROW commodity/NFT listing, order liability, reserved quantity, conversion pool, deadlines, allowances | settle/refund pada market asal; jangan pindahkan liability dengan hanya membuat record |
| Progress | achievement, legacy score/weekly rank, referral eligibility | policy untuk carry-over/ranking reset dan anti-abuse; reward tetap disabled |

## 3. Release blockers
- V0.1.2 immutable. Generator V0.1.3 membuat realm baru dengan state kosong, bukan upgrade database. Belum ada jalur freeze/retire global yang terverifikasi pada source asal. Pembatasan frontend saja tidak memblokir panggilan kontrak langsung.
- Read API seperti Snapshot hanya mencakup sebagian farm (Balance dan enam plot), tidak mencakup seluruh private state. Public getters harus diaudit untuk completeness; snapshot penuh membutuhkan ekstraksi state yang tervalidasi pada block height yang sama, bukan rangkaian query latest. Jangan menggunakan raw secrets atau data social identity.
- Jika tidak ada freeze/burn/lock yang dapat dibuktikan, jangan mengklaim migrasi NFT atau saldo sepenuhnya. Pilihan aman sementara: legacy realm tetap terpisah dan settle kewajibannya; rilis baru fresh dengan persetujuan eksplisit owner dan pengguna jika tidak ada hak yang perlu dipertahankan. Jika ada aset aktif, desain recovery/claim yang dapat mencegah double spend sebelum rilis.
- GROW allowances terikat alamat market lama. Market baru harus mendapat allowance baru dari wallet pengguna. Jangan copy allowance atau memindahkan dana custody melalui fixture. Pool sponsor dan escrow lama tidak otomatis tersedia bagi market baru.
- Gate final: snapshot anchored height/app hash, source hashes, reconciliation semua record dan supply, replay/idempotency, migration dry-run, proof of ownership, verifikasi conservation dan browser acceptance. Tidak ada broadcast sebelum persetujuan.

## 4. GROW utility & adoption
Source mendukung pembelian komoditas, NFT, order/escrow, jasa, kosmetik premium, dan konversi Coin ke GROW yang dibatasi pool serta quota. Keberadaan fungsi bukan bukti adoption. Coin tetap diperlukan untuk core gameplay; penggunaan GROW bersifat pilihan. Usulan setelah rilis: permudah discovery market GROW, tampilkan penawaran barang/jasa antarpemain dan kegunaan kosmetik; jangan paksa pembelian token untuk gameplay dasar atau aktifkan reward sebelum audit. Jangan mencetak transaksi palsu atau memaksa volume.

Read-only probe `script/v013-migration-inventory.mjs` mengamati status paket, jumlah farm/karakter, supply, NFT, order/barter, market custody, conversion state, premium revenue, presale, vault accounting, dan status maksimal 25 listing/order terbaru per kategori per market. Query hanya Onyx public RPC, tanpa wallet atau secret, dengan timeout CI empat menit. Hasil merupakan observasi antara startHeight/endHeight, bukan snapshot migrasi. Count adalah jumlah historis record, bukan active users/volume; OPEN dapat sudah melewati deadline; sampel 25 ID terbaru tidak mewakili semua transaksi. Holder count, unique transacting wallets, volume dan tren 7/30 hari memerlukan indexer event yang tervalidasi. Jangan menyimpulkan nol adoption dari data yang tidak tersedia.

## 5. Next step
Review output inventory sebelum memilih strategi. Jika source realm tidak live, RPC tidak tersedia, atau ada data yang gagal dibaca, laporkan sebagai belum terverifikasi. Tidak ada SC baru atau benchmark skala yang dijalankan oleh workflow ini. Semua hasil benchmark sebelumnya tetap tersimpan.


## 6. Actual Onyx inventory — 10 Desember 2026
[Run 48449142045](https://github.com/ntfound-dev/Growhaven/actions/runs/48449142045) PASS; startHeight=endHeight=1746841; no query errors. Latest-state read, not a complete migration snapshot or proof of all individual assets.

| Realm | Status | Characters | Farms | Coin outstanding | Animal NFT | Tool NFT | Property NFT | Vehicle NFT |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| world_full | live | n/a | 1 | 10 | 0 | 0 | 1 | 0 |
| growhaven_v0_1 | live | n/a | 0 | 0 | 0 | 0 | 0 | 0 |
| growhaven_v0_1_2 | live | 2 | 2 | 91 | 0 | 3 | 1 | 0 |
| growhaven_market_v0_1 | absent | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| growhaven_market_v0_1_2 | live | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| growhaven_v0_1_3 / market | absent | n/a | n/a | n/a | n/a | n/a | n/a | n/a |

V0.1.2 CoinSupply v1|91|0|91; no Coin order or barter records. World Full CoinSupply v1|224|214|10. Do not sum farm counts as unique humans or combine legacy Coin across realms. V0.1.2 market reports zero historical commodity, NFT and GROW order records; conversion funded/paid/available zero, custody liability and balance zero. These are aggregate reads, not exhaustive per-owner stock, equipment or job inventories.

GROW registry key remains `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow.GROW`. Total supply 100,000,000 GROW (100000000000000 micro units); vault holds entire supply, allocation released=0, premium revenue=0, vault surplus=0. LaunchAt=0 and PresaleState=v1|0|0|0|0. At the observed block no GROW is outside the vault. This does not establish historical token transfer volume, service activity, or unique users.

## 7. Compatibility and decision gate
- V0.1.3 generator retains the existing GROW realm as dependency and rewrites the World/Market realm paths. Existing GROW supply must not be reinitialized or replaced. Signed local BuyCommodity previously passed; production compatibility and exact live source/authorization still need release verification.
- The small number of current V0.1.2 farms and four live NFTs makes individual reconciliation more practical than implementing a bulk migration framework. This is a recommendation, not permission to reset the two players.
- Proposed fresh testnet realm with legacy access retained requires owner/user agreement. If preservation inside V0.1.3 is required, verify each character, Coin, inventory, four NFTs and active production, then design a one-time entitlement mechanism that cannot double-use old assets. No global freeze or safe cross-realm identity transfer has been verified. Do not create duplicate NFTs or grant equivalent spendable Coin without approved policy.
- Do not configure LaunchAt merely to populate the market: SetLaunch is controller-restricted and one-time, and sale/reserve releases have independent constraints. GROW distribution, vesting, and conversion funding require separate economic approval. No launch date, presale, token release, funding, or token transfer is authorized by this audit.
- Next: targeted verification of exact candidate GROW/Market compatibility and frontend ABI/wallet acceptance. Browser acceptance last cancelled. No rerun of passing million-entry benchmarks.

## 8. Individual reconciliation preflight

GROW compatibility [48450135429](https://github.com/ntfound-dev/Growhaven/actions/runs/48450135429) PASS, live source and signed conversion/escrow. For the currently small V0.1.2 population, a new bounded read-only reconciliation enumerates CharacterOwner by ID, checks Coin sum against outstanding supply, collects public inventory and production views, verifies each typed tool and property NFT owner against the ledger, and checks zero historical orders and custody. Scope max 20 characters; unsupported animal/vehicle inventory or nonzero market records require explicit review. JSON artifact includes public on-chain owner/profile/stock data; console prints aggregates. No signing, import or mint. This is not exhaustive private state or a height-anchored snapshot, even if height stays stable. Migration policy still requires explicit decision and no duplicate entitlement. No Onyx addpkg simulation using production secrets until release gates and scope approved.

### Reconciliation parser correction
Initial run 48450484468 failed with Invalid address response; no state mutation. The probe now accepts exactly one complete checksummed Bech32 address irrespective of qeval's named-type display, and retains independent profile/ledger owner comparisons and supply checks. Only the read-only reconciliation workflow is intentionally retriggered; no SC changes. New run not yet verified.


## 9. Individual reconciliation verified
[CI 48454562376](https://github.com/ntfound-dev/Growhaven/actions/runs/48454562376) PASS. At blocks 1747483–1747484: 2 characters, 2 farms, 91 outstanding and reconciled Coin, 3/3 tool NFTs and 1/1 property NFT matched owner indexes; no animal/vehicle NFTs, Coin orders, barter, GROW listings or orders; zero market custody. No query errors. The height changed during latest-state reads, so this is not an atomic migration snapshot. Browser Acceptance 48454562206 CANCELLED; Frontend CI 48454562138 PASS.

## 10. Unsigned release preflight
New read-only workflow checks exact contract/source generator unchanged from successful GROW compatibility run, checks reconciliation evidence, builds both unsigned packages twice and compares bytes, validates manifest digests, package paths, existing GROW import and market callback authority, then checks both new packages absent on synchronized Onyx. Reports source size and indicative source-byte deposit using historical 100 ugnot/byte only. No signer, secret, actual addpkg simulation, GPAS cost, or deployment. Source bundle remains development-incomplete, broadcast_authorized=false.

Migration policy remains unapproved: retain legacy state and separate fresh testnet progression only if owner and affected players explicitly accept; otherwise build verified one-time migration with old asset retirement/locking and anchored complete state. Do not copy or reset existing balances automatically. World must be deployed before Market can be simulated against the exact live World; no separate release activation until both validated. Actual Onyx simulation and deployment remain gated by approved migration strategy and frontend acceptance. No new Character NFT/premium packs included in V0.1.3.


## 11. Verified unsigned preflight and manual simulation handoff
CI [48456041765](https://github.com/ntfound-dev/Growhaven/actions/runs/48456041765) PASS at height 1747660. World: 36 files, 315915 source bytes, indicative source-only deposit 31.5915 GNOT at historical 100 ugnot/byte. Market: 7 files, 21983 bytes, indicative 2.1983 GNOT. Total 337898 bytes / 33.7898 GNOT indicative only; not actual storage, GPAS activation, gas fee or maximum total cost. Both V0.1.3 realms absent; manifest development-incomplete, broadcast_authorized=false. Frontend CI PASS; Browser Acceptance was still in progress when checked.

Prepared workflow .github/workflows/onyx-v013-world-simulation.yml (workflow_dispatch only) and release-tools/simulate-v013-world.sh. No auto trigger or actual execution. Manual gate requires exact current main, unchanged tested contract sources, explicit legacy-retention consent decision, successful Browser Acceptance with unchanged frontend and simulation-only authorization. This is a proposed fresh-realm path, not a completed asset migration; no legacy assets imported or removed. If preservation within V0.1.3 is required instead, this gate is inappropriate: implement audited migration first. The subsequent protected job uses pinned gnokey and -simulate only; validates package absence before/after and exact GROW source. Ceilings 450M gas and 90 GNOT max deposit are historical simulation parameters, not approved spend. Market simulation requires matching live World and therefore is not executed at this stage. Do not deploy merely because simulation passes; release blockers remain. No production secret accessed or CI benchmark repeated in this checkpoint.


## 12. Simulation-only execution authorization
Owner requested continuation after browser recovery passed. The World addpkg simulation is independent of selecting a migration policy: it does not commit a transaction, move any assets, reset progression or authorize a fresh realm release. The explicit migration-consent input is removed from this simulation-only workflow, not from the final release requirements. A single targeted main push from parent 5ecd0112ce5b71f7b61d8627e175a6ed32540f7a with marker [simulate:v013-world] triggers the existing protected GNO_MNEMONIC job after exact source and both browser evidence checks; any future execution requires explicit manual dispatch with simulation_only=true. Environment protections remain in place. The signed CLI invocation remains -simulate only, exact World realm and wallet scope, before/after both candidate packages absent. Market simulation deferred until its exact World dependency is live. No automatic deployment path. Migration approval, referral/ranking/economic audit decisions and broadcast authorization remain outstanding; no consent inferred from the request to simulate. Results pending.


## 13. Verified Onyx World simulation and migration decision checkpoint
CI [48463410555](https://github.com/ntfound-dev/Growhaven/actions/runs/48463410555) PASS: gate and simulate. Gas wanted 450000000, used/estimated 405873798, suggested 426167488, estimated gas fee 426167 ugnot (0.426167 GNOT). World source-only indicative deposit 31591500 ugnot; actual storage deposit / total deployment cost not reported. Both candidate packages absent before/after at heights 1748548–1748549. No broadcast. Frontend CI 48463410666 PASS.

Current direction: preserve V0.1.2 state and access. No automatic reset, no duplicated assets, no token distribution. The examined legacy character/starter/farm/market/NFT entry points do not expose a verified complete retirement/freeze/export mechanism. A same-owner copy would leave legacy balances usable; a public inventory is not sufficient to reconstruct all private state, production or cooldowns. Two accounts, 91 Coin and four NFTs were previously reconciled. We cannot label either strategy executed or consent obtained.

New diagnostic height-pinned snapshot probe uses a single requested height and matching block identity; requires every query response to explicitly confirm the requested height, repeats the block identity and retains all reconciliation checks. If historical query height is unsupported or unverifiable, it records failure and the workflow summarizes that migration remains blocked (green CI only means the probe ran; check artifact heightPinned/reconciled). Even a verified public snapshot is not an authenticated full-state export, does not freeze source, and does not authorize import. No signing or secret. No core SC change. Next decision: preserve legacy access with separate fresh testnet progression ONLY with explicit agreement from owner and affected players; or require continuity within V0.1.3 and develop an audited transfer/retirement design, including source limitations and replay protection. No deployment until owner authorizes strategy and release gates.

## 14. Snapshot RPC compatibility correction
Run 48463753878 completed as a diagnostic but reported heightPinned=false, reconciled=false, zero verified height responses, error Snapshot block identity unavailable at 1748585. Do NOT count the green diagnostic as a migration pass. Unanchored reconciliation 48463753849 still matched 2 farms, 91 Coin, 3 tool and 1 property NFT, no market obligations, across heights 1748584–1748585. Frontend CI and Browser Acceptance 48463753921 / 48463753939 both passed. Official Gno RPC docs (https://docs.gno.land/resources/rpc-endpoints/) specify block identity under block_meta; corrected parser checks block_meta.block_id.hash, header height and chain ID, and compares the repeated identity. ABCI response Height still must match every query. Snapshot job now fails on any missing proof/consistency rather than reporting green diagnostic. No old benchmark re-run intentionally; existing repository push workflows may trigger. No migration or deployment. Actual historical query support still needs verification.
