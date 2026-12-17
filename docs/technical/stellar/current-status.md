# Status rilis Stellar Testnet

Diperbarui 17 Desember 2026 (WITA). Ini bukti deployment dan transaksi nyata di Testnet, bukan klaim integrasi browser atau mainnet.

| Tahap | Status | Bukti |
|---|---|---|
| Rust native, ABI, enam ukuran WASM | 54 tes lulus | [CI 49786301313](https://github.com/ntfound-dev/Growhaven/actions/runs/49786301313) |
| Benchmark populasi | 1K/10K lengkap; progres 70.200 sebelum timeout | [Laporan](benchmarks.md) |
| Deployment gameplay | Lima kontrak dan binding terverifikasi | [CI 49802669796](https://github.com/ntfound-dev/Growhaven/actions/runs/49802669796) |
| Gameplay bertanda tangan | 19 transaksi SUCCESS, 53 pemeriksaan lulus | [CI 49925789707](https://github.com/ntfound-dev/Growhaven/actions/runs/49925789707), [laporan](testnet-verification.md) |
| TGROW | Belum dideploy; dua otoritas permanen diperlukan | [Panduan](deploy-testnet.md#tgrow-deployment-terpisah) |
| Browser wallet dan frontend | SDK/Chromium fixture lulus; 69 dari 78 command World terhubung; belum diuji melalui wallet fisik | [CI 49973773988](https://github.com/ntfound-dev/Growhaven/actions/runs/49973773988) |
| Auto-sign Stellar | Belum tersedia; tidak menggunakan sesi Gno | [Arsitektur](architecture.md) |
| Vercel Production | Saat audit 17 Desember, masih `c78c8e1`, belum memuat integrasi Stellar terbaru | [Deployment](https://vercel.com/frendicahyow-1676s-projects/growhaven/4ruzX3wDVMPdrCDigtZEUh4ozBW3) |
| Mainnet, audit eksternal, bridge | Belum disetujui atau dibuktikan | [Audit](../../../contracts/stellar/AUDIT.md) |

## Alamat kontrak

Network: Stellar Testnet. RPC: https://soroban-testnet.stellar.org. Passphrase: `Test SDF Network ; September 2015`. Deployment selesai 16 Desember 2026, 13:02 UTC (21:02 WITA). Source WASM: [2199327](https://github.com/ntfound-dev/Growhaven/commit/21993273ef4bde495e46e8588d58aa6e9976dbdf). Settlement dan Review Disabled.

| Modul | Contract ID / explorer | WASM (B) |
|---|---|---:|
| World | [CBPSKUQ5R3MPG237LJL3WPV3H4GGVF3GABUXYA65JJKU6XG7TJSTPO7D](https://lab.stellar.org/r/testnet/contract/CBPSKUQ5R3MPG237LJL3WPV3H4GGVF3GABUXYA65JJKU6XG7TJSTPO7D) | 128981 |
| Rules | [CBO3F2D7B4B6PXYT332JC7LZT7GG77TG3LUI55J2QDMBLXSLSTOSJGM5](https://lab.stellar.org/r/testnet/contract/CBO3F2D7B4B6PXYT332JC7LZT7GG77TG3LUI55J2QDMBLXSLSTOSJGM5) | 32178 |
| Ranking | [CDREK5NKXEZ2KB25OX3DIKKUNQHMYRTJ67YKCCUW5E2HAU5TJWPR5TZI](https://lab.stellar.org/r/testnet/contract/CDREK5NKXEZ2KB25OX3DIKKUNQHMYRTJ67YKCCUW5E2HAU5TJWPR5TZI) | 9380 |
| Settlement | [CAH5OJEBEAMNFRQOAVKTHFRAHMIHMUG7OGFZZJM5M22MVBNGRCPI5K2O](https://lab.stellar.org/r/testnet/contract/CAH5OJEBEAMNFRQOAVKTHFRAHMIHMUG7OGFZZJM5M22MVBNGRCPI5K2O) | 12603 |
| Commerce | [CA5FJNEBTBKUSK567WWWI2FF6GVR753QEB3NRZEA2N2R33AFVB5JTYZQ](https://lab.stellar.org/r/testnet/contract/CA5FJNEBTBKUSK567WWWI2FF6GVR753QEB3NRZEA2N2R33AFVB5JTYZQ) | 10883 |
| TGROW | Tidak ada ID aktif; jangan gunakan ID prediksi manifest | 36979 |

[Transaksi deployment World](https://stellar.expert/explorer/testnet/tx/4a737d201b2e3d7dd7c34e64303def84cf4a20c70fd7781d16ea452dd1255d95). Manifest dan log publik tersedia di artefak `stellar-testnet-core-manifest` pada run deployment. Deployer core disposable tidak dipertahankan. Testnet reset/archival dapat mengubah ketersediaan state; verifikasi ulang RPC sebelum memakai alamat. Tidak ada redeployment otomatis. Gno Onyx V0.1.3 tetap terpisah.

## Audit integrasi frontend (17 Desember 2026)

Baseline `b2785a0`: empat CI yang terpicu lulus; baseline gameplay `d547807`: delapan workflow lulus, Browser umum cancelled pada batas 7 menit setelah PASS estate desktop. Batas job dinaikkan ke 10 menit; workflow Browser baru belum dibuktikan pada baseline audit. Tidak ada benchmark populasi yang dijalankan otomatis.

- Katalog ABI: 69 command World tersedia, 9 sengaja dikunci. Ini bukti encoding dan cakupan UI, bukan 69 transaksi live sukses. Direct methods seperti transfer NFT dan expiry escrow belum memiliki jalur tulis UI. Read routes/parameter perlu smoke tambahan terhadap ABI deployment.
- Empat profesi: starter, aksi produksi, panel fasilitas, HUD, avatar, analog, navigasi, interior dapur/workshop dan model apiary telah diimplementasikan. Belum ada parity lengkap rumah/gudang, perluasan lahan/hewan secara visual, animasi dua tangan, lampu/pagar/wardrobe visual, tutorial dan multiplayer Stellar. Apiary compact menampilkan enam hive; panel mencakup semua NFT.
- Marketplace masih input ID/quote manual. Discovery/index, daftar transaksi, lifecycle delivery/barter/NFT, dan tes dua wallet diperlukan. Beberapa pilihan resep alat perlu diselaraskan dengan Rules; hammer/saw/anvil tidak terdapat dalam daftar equipment recipe aktual.
- Wallet: simulasi, fee consent, verifikasi envelope, journal per akun/world dan receipt. Perbaikan audit menambahkan Web Locks lintas tab pada submit/receipt dan fail closed bila browser tidak mendukung; auth simulation yang hilang ditolak. CI perubahan ini masih perlu diverifikasi. NOT_FOUND berkepanjangan, ERROR sebelum ledger, archival, dan recovery setelah batas retensi masih terbuka. Tidak boleh menghapus journal atau mengirim ulang otomatis tanpa bukti definitif.
- Release gate: Vercel harus memakai SHA yang telah diuji, cek build sebenarnya, uji Varial/HP/PC dan regresi Adena fisik. Gno dan Stellar harus tetap terisolasi. Jangan mengklaim frontend production aktif hanya dari GitHub Actions. TGROW, mainnet, dan audit keamanan eksternal belum selesai.

### Perbaikan lanjutan
Panel lookup order/barter/NFT membaca record berdasarkan ID, memperlihatkan status, harga, deadline, serta aksi berdasarkan pemilik/partisipan. Tiga direct expiry methods dihubungkan melalui allowlist; simulasi tetap berwenang. Handbook lokal empat profesi tidak mengirim transaksi atau mengklaim hadiah. Pilihan craft equipment diselaraskan dengan daftar Rules aktual. Pencarian listing global, direct transfer NFT, pengujian settlement dua wallet nyata, recovery journal, multiplayer dan auto-sign masih terbuka. CI patch ini belum diverifikasi saat commit.

### Pemulihan receipt
Baseline b5e3557: kesembilan workflow lulus. Journal baru menyimpan batas waktu envelope dan ledger simulasi. NOT_FOUND hanya dapat dibersihkan bila RPC tepercaya masih menyimpan seluruh interval inklusi dan waktu ledger sudah melewati batas transaksi; tanpa bukti itu (termasuk journal lama dan history terarsip) status tetap pending. Tidak ada auto-resubmit atau penghapusan berdasarkan jam perangkat. Pengguna wajib menyetujui aksi baru. Rujukan: https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction . Tes fixture menutup expiry, batas waktu, kehilangan history, hash salah dan legacy journal. Patch ini belum diverifikasi CI saat commit.

### Rumah dan gudang
Baseline a8c09a5: delapan workflow lulus, Browser umum cancelled. Rumah dan gudang empat profesi memakai cottage asli dengan pintu, collision, cutaway dan titik interaksi. Gudang menampilkan stok yang dikonfirmasi, reservasi order/barter, kapasitas dan NFT alat; model rak hanya merepresentasikan item yang dimiliki. Tidak ada inventori lokal atau transaksi deposit/withdraw baru. Tes unit dan browser ditambah; hasil CI patch ini belum diverifikasi.

### Discovery marketplace
Order/barter recent discovery memakai event `market_changed` dari Commerce yang dipin. Maksimal 720 ledger terakhir, tiga halaman (50 event/halaman), 12 record dibaca ulang, deduplikasi dan scope contract/topic. Data event tidak dipakai untuk menetapkan saldo/fee/harga; record terminal dikeluarkan, setiap aksi tetap disimulasikan. Bukan index global. NFT listing tidak memancarkan event listing khusus pada deployment ini; lookup ID tetap tersedia, index durable dan historical NFT belum selesai. Tes transport menggunakan ScVal fixture, bukan bukti RPC live. Dokumentasi: https://stellar.github.io/js-stellar-sdk/reference/network-rpc/ .

### Wardrobe Stellar
Wardrobe memakai read World::wardrobe yang dipisahkan dari Player, diproyeksikan ke enam slot Rules, hanya NFT yang ada dalam map kepemilikan dan equipped valid. UI equip/unequip/reset melalui transport yang sama; avatar memakai shared cosmetic rig setelah refresh receipt. Tidak ada mint, NFT palsu, local ownership, atau pembelian TGROW. Metadata artwork on-chain belum tersedia (URI collection kosong); tampilan 3D lokal bukan bukti metadata. Tes fixture mencakup equip/unequip dan invalid wardrobe. CI patch ini belum diverifikasi saat commit.

### Multiplayer presence Stellar
Endpoint `/api/stellar-presence` memakai Redis atomik yang sama tetapi namespace fixed `stellar-testnet-v1:<profession>` terpisah dari Gno dan environment. Satu room anonim per profesi, maksimum 40 pengunjung, heartbeat 5 detik, TTL 25 detik. Opt-in; hanya token acak dan posisi scene kasar, tanpa wallet/username/chat/otoritas gameplay. Peer visual tidak mengubah collision, kepemilikan, produksi atau saldo. Tes API, Redis dua pemain dan browser fixture ditambahkan. Ini presence profesi, bukan public village lintas profesi, verified identity, chat, shared estate permissions, ataupun multiplayer gameplay authoritative. Redis production dan dua browser nyata belum diverifikasi; CI patch belum terverifikasi.

### Public Village Stellar
Baseline dd59955: API, backend/Redis, Stellar Frontend, frontend dan Browser V0.1.3 lulus; Browser umum masih berjalan saat audit. Public Village memakai layout identik bagi seluruh profesi, Market Hall, Orders & barter, NFT, Quest Board dan portal kembali. Satu renderer aktif per scene, presence opt-in terpisah di scope `stellar-testnet-v1:village`, tidak membawa token presence antar-scene. Panel produksi disembunyikan di Village (batas presentasi, bukan aturan geografis kontrak). Identitas, chat, akses tamu estate, server-authoritative movement dan pengujian live production masih terbuka. Tes unit, Redis dan browser ditambah; CI patch belum terverifikasi.

### Chat proof foundation
Baseline acaa635: Stellar Frontend, API, backend, frontend dan Browser V0.1.3 lulus. Primitif SEP-53 server memverifikasi Ed25519 StrKey checksum, origin/room/token-bound nonce 180 detik, atomic single-use, sesi 900 detik, label fingerprint dan teks terbatas. Bukti satu public key bukan bukti kontrol akun multisig atau username on-chain. Tes reference vector SEP-53 dan replay ditambahkan. Endpoint, wallet UI, moderation, dan aktivasi chat belum diaktifkan pada commit fondasi ini.

### Chat preview integration
SEP-53 foundation 815d488 backend/API/frontend passed. Room-bound message verification is connected to Varial signMessage, optional chat UI, server-issued fingerprint, 72-character messages and mute bubbles. Chat is blocked in production even with STELLAR_CHAT_ENABLED=true; explicit flag permits preview only. Wallet physical compatibility, abuse reporting/moderation, independent review and real Redis/preview acceptance remain release gates. No transaction, delegation, or spending authority from chat proof. UI and transport tests still need CI verification.

### Moderasi chat preview
Baseline 64d174b: Stellar Frontend, Wallet Transport, Browser Wallet, API, Backend dan Frontend lulus. Chat preview kini memerlukan STELLAR_CHAT_ENABLED=true, STELLAR_CHAT_REPORT_SECRET dan STELLAR_CHAT_MODERATOR_TOKEN (dua secret terpisah minimal 32 byte, server-only). Evidence HMAC terikat reporter/room/pesan selama 120 detik, queue terpisah dari Gno (1000/hari, retensi 7 hari), operator API /api/stellar-chat-moderation menerima Bearer server-only, list/review dismiss atau mute fingerprint 10/60/1440 menit. Tidak ada sanksi ekonomi. UI hanya mengirim evidence pesan yang terlihat. Redis integration dan operator guard tests ditambah. Production tetap dikunci; pengujian live wallet, preview multi-client dan audit independen masih diperlukan. CI patch belum terverifikasi.

### Audit auto-sign dan release
Baseline a7f64dd: enam workflow lulus. Auto-sign belum diaktifkan: current classic account transport tidak memiliki delegasi on-chain terbatas yang tervalidasi. Lihat [session authorization](session-authorization.md) untuk rancangan lab smart account OpenZeppelin dan acceptance gate. Tidak ada private key wallet atau timer palsu. Vercel production build untuk SHA a7f64dd7b3a328590df9a53254c104cd4f8d3e77 dimulai (dpl_CwrpmRoSVFRuUUbnmAkD9ucT5fea); status publik harus diverifikasi terpisah.

### Marketplace storage pagination
Production a7f64dd verified READY at public domain. Global ID-range browse uses direct getLedgerEntries for pinned Commerce counters MarketOrderCount/MarketBarterCount and World AssetSequence; 12 IDs per page, no event retention dependency, no indexer service or new contract. NFT browse reads AssetListing, filters Coin price > 0, and existing inspection reads AssetInfo and current listing before approval. Missing/archived entries remain unknown; absent counters fail closed. Pages are not a consistent historical snapshot and may include expired records until explicit expiry. This is bounded live storage pagination, not a durable global search index. SDK XDR fixtures and browser tests added; actual RPC verification and CI remain required.

### NFT display metadata and marketplace correction
Baseline f181470: Stellar Frontend and core CI passed; Wallet Transport failed on SDK v17 XDR durability enum call. Corrected to the enum property. NFT inspection now reads AssetInfo, canonical SEP-50 owner_of and listing separately; seller/owner mismatch disables listing actions. Class artwork for all nine classes, metadata JSON export and explicit display-only schema; no on-chain URI change, mint, ownership mutation or guarantee of transferability while equipped. Tests updated; current CI and actual live RPC storage pagination remain unverified.

### SDK v17 XDR follow-up
474a68a: core, frontend, wallet browser, API, backend, Browser V0.1.3 lulus; transport gagal pada union getter v16. Migrasi penuh market ledger read dan fixture ke `type`, `value`, struct fields dan `ExtensionPoint.v0()` berdasarkan [SDK v17.5.0 migration guide](https://github.com/stellar/js-stellar-sdk/blob/v17.5.0/docs/migration/xdr-migration.md). Fixture round-trip XDR; tambahan read-only RPC smoke untuk counter order/NFT dan barter jika tersedia. Tidak menggunakan Friendbot atau transaksi. CI belum terverifikasi. Counter yang hilang tidak dianggap nol, dan scan bukan index historis.

### Verifikasi RPC marketplace — 17 Desember 2026
Commit `24d9bc2`, [Wallet Transport run 49996287176](https://github.com/ntfound-dev/Growhaven/actions/runs/49996287176), selesai sukses. SDK 17.5.0, 69 route aktif dan 9 dinonaktifkan; empat workflow Stellar (Transport, Browser Wallet, Frontend Integration, Smart Contract) lulus.

| Data storage | Hasil read-only pada ledger 6293392 |
|---|---|
| MarketOrderCount | 1; record terbaca, tidak Open/Accepted |
| AssetSequence | 21; scan 12 + 9 ID, tidak menemukan live AssetListing |
| MarketBarterCount | Entry tidak tersedia; tidak diasumsikan nol |

Tidak ada transaksi baru dalam smoke ini. Belum ada bukti listing NFT aktif atau barter aktif berhasil ditemukan melalui RPC live; fixture menguji jalur itu. Counter/entry yang hilang dapat berarti belum diinisialisasi atau terarsip. Metadata JSON yang dapat diekspor adalah representasi tampilan berdasarkan AssetInfo dan owner_of, bukan URI koleksi yang didaftarkan ke SEP-50. URI koleksi masih kosong; artwork tidak membuktikan pemilikan ataupun status idle. Tidak ada migrasi atau upgrade kontrak. Auto-sign tetap manual sampai smart-account policy tervalidasi.

Vercel production deployment `dpl_HXKwar9a5tfxBt7NYfoPHmqyESfu` dimulai dengan SHA `24d9bc2d564f6e2c78157e1ab26da45445fbf56f`; status READY dan alias publik harus diperiksa terpisah. Chat tetap tidak aktif di production.
