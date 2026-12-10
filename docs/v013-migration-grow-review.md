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
