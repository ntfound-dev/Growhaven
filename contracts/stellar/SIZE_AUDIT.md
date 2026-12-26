# Stellar WASM size audit

## Current Protocol 30 artifacts

| Artifact | Bytes |
|---|---:|
| World | 131019 |
| Rules | 31345 |
| Ranking | 9230 |
| Commerce | 71686 |
| Settlement | 14420 |
| TGROW | 37375 |
| Session account | 29964 |
| Session policy | 12881 |
| Session verifier | 1156 |

World has 3935 bytes (3.0%) headroom under 131072 bytes. [Core build](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008), [session build](https://github.com/ntfound-dev/Growhaven/actions/runs/50722754721), [latest CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50733451111). Reviewed artifact sizes, not throughput or maximal state proof. Older mixed-language engineering notes below are historical.

---

## Historical engineering record — not current instructions


Tanggal 16 Desember 2026. Baseline `c4c6eab`, [CI #40](https://github.com/ntfound-dev/Growhaven/actions/runs/49754952630). Audit internal berbasis kode dan artefak CI, bukan sertifikasi keamanan eksternal.

## Kesimpulan

Jangan menambah kontrak hanya untuk mengurangi ukuran World. Pemisahan penyimpanan dan facade mempertahankan sebagian besar logika transaksi serta menambahkan serialisasi dan pemanggilan lintas kontrak. World masih tidak dapat diunggah ke Testnet: batas protokol terverifikasi 131.072 byte, World 149.360 byte (kelebihan 18.288 byte). Native tests 47/47 lulus, tetapi bukan bukti kelayakan deployment.

## 1. Bukti ukuran

| Tahap | World (byte) | Pengurangan dibanding tahap sebelumnya |
|---|---:|---:|
| ABI mutation ramping, sebelum split | 163.949 | — |
| Ranking | 160.758 | 3.191 |
| Rules v1 | 154.004 | 6.754 |
| Rules v2 kosmetik | 153.666 | 338 |
| Settlement | 150.339 | 3.327 |
| Commerce | 149.360 | 979 |

World berkurang 14.589 byte sejak baseline ramping (8,90%). Total ukuran keenam artefak sekarang 235.498 byte, dibanding 200.928 byte untuk World+GROW pada CI #34 (bertambah 34.570 byte). Total ini bukan batas jaringan, tetapi memperlihatkan duplikasi/overhead artefak; tidak dapat dipakai langsung untuk menghitung gas. Rules dan Settlement tetap memiliki alasan pemisahan tanggung jawab yang sah; tidak perlu membatalkan keduanya tanpa pengukuran.

| Artefak CI #40 | Byte |
|---|---:|
| World | 149.360 |
| GROW | 36.979 |
| Ranking | 9.380 |
| Rules | 16.293 |
| Settlement | 12.603 |
| Commerce | 10.883 |

SHA256 World: `43995b053075526d885be707b07303d9ba0a03d76054cd1b1fedeca70f0e99a2`.

| Bagian WASM World (termasuk header bagian) | Byte | Persentase |
|---|---:|---:|
| Code (10) | 108.029 | 72,33% |
| contractspecv0 | 29.115 | 19,49% |
| Data (11) | 8.170 | 5,47% |
| Lainnya termasuk header file | 4.046 | 2,71% |

Metadata spesifikasi bukan sampah. Jangan menghapus/memotong spec, metadata environment, atau menaikkan gate hanya untuk lolos. Workspace sudah memakai opt-level z, LTO, codegen-units 1, panic abort, strip symbols, spec shaking v2, dan Stellar CLI optimize. Belum ada profil per fungsi; besar file sumber bukan ukuran WASM per modul. Tidak ada dasar untuk mengklaim penghematan tertentu sebelum eksperimen build.

## 2. Penyebab dan prioritas

| Temuan | Bukti | Dampak |
|---|---|---|
| ABI terlalu lebar | 144 deklarasi pub fn dalam world/src/lib.rs, termasuk constructor dan policy; trait SEP-50 juga menambah entrypoint | Dispatch, glue dan spesifikasi tetap besar meski implementasi dipisah |
| Player aggregate | 51 field dalam satu persistent Key::Player; maps tanaman, hewan, apiary, cafe, workshop, inventory, jobs, activity untuk semua profesi | Read/convert/write keseluruhan record pada aksi kecil; state maksimum dan overhead serialization belum diukur |
| Commerce hanya memindahkan lifecycle | market.rs masih menangani seluruh escrow, stok, kapasitas, referral, rank | Pengurangan bersih 979 byte; biaya invokasi tambahan |
| Ranking terlalu sering disinkronkan | player::save selalu memanggil ranking::sync; Ranking menerima hingga empat score, AVL menghindari rewrite bila skor sama | Meskipun poin sama, masih ada cross-contract call, pembacaan node, dan TTL |
| Katalog facades | World tetap ekspor starter_terms, npc_quote, recipe_terms, equipment_recipe, cafe_price_cap, dll | Duplikasi ABI di Rules dan World |
| Trust binding | Rules memeriksa versi, modul lain binding World; tidak membuktikan hash kode saat deploy | Deployment wajib verifikasi manifest hash + alamat; jangan terima kontrak spoof ber-versi benar |
| Auth | Tes negatif dengan set_auths kosong ada; sebagian besar alur positif mock_all_auths | Belum cukup membuktikan signature tree wallet sebenarnya; buat scoped MockAuth / WASM simulation dan wrong-contract test |
| TTL | Key persistent disentuh pada get/set; instance binding terpisah | Belum ada uji archive/restore semua dependency, termasuk OZ state, escrow, stake, reserve, nonce dan World binding |

Prioritas kritis: ukuran World >128 KiB. Prioritas tinggi: ukuran state penuh, auth lintas kontrak, atomic rollback dan TTL. Batas data entry terverifikasi 65.536 byte, key 250 byte. Tidak ada bukti Player terisi maksimum melebihi 64 KiB; itu risiko yang harus diukur, bukan bug yang sudah terbukti.

## 3. Resource baseline

Native SDK, CI #40. Bukan estimasi fee atau WASM runtime network.

| Operasi | Instruksi native | Write bytes (total transaksi) |
|---|---:|---:|
| Starter Farmer | 1.248.420 | 5.640 |
| Starter Rancher | 1.937.756 | 7.460 |
| Starter Chef | 2.085.861 | 6.416 |
| Starter Craftsman | 2.202.778 | 6.404 |
| Plant | 769.700 | 3.544 |
| Feed | 797.058 | 4.448 |
| Harvest | 949.379 | 3.788 |
| Order settle | 4.509.971 | 10.188 |

Data ini total seluruh write entries, bukan ukuran serialized Player. Untuk audit state, ukur XDR Player starter, Player dengan 24 plot, 48 animal slots/24 koloni, warehouse 240, job/facility penuh, serta reserve aktif dan transfer dua pemain. Bedakan fixture sintetis dari state yang benar-benar dapat dicapai. Jalankan resource sampling per transaksi, bukan agregasi banyak operasi dalam satu invocation. Uji restore TTL dan re-simulation. Jangan mengklaim dukungan satu juta pemain berdasarkan native sample kecil.

## 4. Rencana teknis terbaik (belum diimplementasikan)

**A. ABI ramping, adapter sebagai facade tunggal.** Hilangkan duplikasi read/policy entrypoints yang aman dipanggil langsung pada modul asal. Contoh: npc_quote -> Rules.quote, starter_terms -> Rules.starter, recipe_terms -> Rules.recipe, equipment_recipe -> Rules.equipment, cafe_price_cap -> Rules.cafe_cap; order/barter reads -> Commerce; leaderboard/finalize/wins -> Ranking; custody/position/state/treasury -> Settlement. Rank position membutuhkan player ID yang sah; quote conversion dan pack availability membutuhkan state World, sehingga pertahankan wrapper yang mempunyai validasi tambahan. Jangan memindahkan write yang masih mengubah state World. Owner-authenticated fund/unstake dapat diarahkan langsung ke Settlement setelah tes dan adapter. Pertahankan semua fitur UI dan standar token OZ. Kontrak Stellar masih belum deployed, perubahan ABI boleh dilakukan hanya bersama peta kompatibilitas, tests, dokumentasi, dan adapter. Gno tetap independen. Ukur build varian A sebelum lanjut; tidak ada janji penurunan 18.288 byte.

**B. Kurangi ekspor aksi yang berulang dengan API typed dan bounded.** Prototipe command enum per domain (misalnya MarketCommand atau RanchCommand) dengan payload eksplisit, owner auth pada root dan result error yang stabil. Bandingkan spec/code/exports sebelum-sesudah; enum dapat menambah spec sehingga hanya pertahankan bila terukur. Jangan membuat dispatcher string bebas atau generic mutation. Pertahankan entrypoint standar SEP-50. Jangan ubah error priority atau replay guarantees tanpa regression test.

**C. Pisahkan state dan eksekusi gameplay, bukan hanya penyimpanan.** Rancang state Identity, Wallet/Inventory/Escrow, Needs dan state per profesi. World memegang identitas permanen, Coin issuance/spend, kapasitas, NFT ownership, settlement atomik. Mulai prototipe Ranch/Apiary Engine (state machine animal, breeding, colony, dan waktu), dengan input state yang ringkas dan hasil typed, bukan copy seluruh Player lintas kontrak. Pilih domain-state contract dengan operasi World-only yang tidak dapat membuat Coin, memindah NFT, atau mengkredit stok; atau pure calculation engine tanpa storage dan tanpa auth pengguna, World menerima plan hasil immutable code dan menerapkan perubahan terbatas (item, qty, biaya, energy, nonce/slot yang terkait). Verifikasi hasil terhadap aturan domain dan keterikatan owner/role/NFT, batas output, snapshot/state version, replay, dan conservation. Jangan callback bebas, generic setter, generic mint/credit/debit, atau mempercayai plan dari user. Compare footprint, WASM, dan state parity. Jika pemisahan Ranch engine belum cukup, evaluasi Farmer/Chef/Craftsman atau domain asset terpisah; jangan sekaligus merombak seluruh ekonomi.

**D. Commerce dievaluasi ulang.** Simpan untuk saat ini karena lifecycle jelas dan diuji. Jangan tambah listing NFT ke Commerce hanya untuk ukuran; kepemilikan aset dan transfer state produktif harus atomik. Jika varian ABI/engine menunjukkan Commerce tidak sepadan, bandingkan variant re-merge dengan test identik, lalu pilih berdasarkan headroom, resource dan trust surface. Tidak ada deployment sehingga migration produksi tidak diperlukan.

**E. Optimasi state writes dan Ranking.** Ukur terlebih dahulu; pindah dari aggregate Player ke domain records bertahap. Sync hanya ketika score derived benar-benar berubah, bukan mengabaikan perubahan ekonomi atau minggu. Hindari duplikasi entrypoint dan data tanpa bukti. Tambahkan test score rollover, signed cash, escrow Wealth, referral, stale TTL.

## 5. Acceptance gate

- Target internal World <=120 KiB (122.880 byte), ideal 90–110 KiB jika realistis. Tidak mengubah 128 KiB gate aktual.
- Semua kontrak <= cap terverifikasi. Native 47 baseline tests dipertahankan secara semantik, termasuk negative auth/rollback, 12 pack matrix, empat profesi dan sembilan leaderboard. Tambahkan test max state/size, scoped authorization, invalid module, cross-contract rollback, archiving, ABI adapter mapping.
- Catat SHA256, bytes, section breakdown, ABI/function count, resource sample, pinned dependency lock, exact code hashes dan binding, jaringan/protokol. Perbandingan varian pada toolchain sama. CI hijau bukan release gate; jalankan strict preflight dan RPC simulate semua fitur utama.
- Tidak menyentuh Gno/Onyx, tidak deploy mainnet. Jangan memanggil hasil audit internal sebagai external audit atau production-ready.

Keputusan audit: hentikan pemisahan storage kecil; mulai eksperimen ABI ramping dan role-state engine bertahap. Jangan menyatakan keberhasilan pengurangan sebelum hasil build. Audit ini hanya dokumentasi dan bukti, tidak mengubah kode kontrak atau API.

## Experiment A — ABI routing
Remove 19 redundant World exports (see ABI.md), route directly to immutable Rules, Ranking, Commerce and Settlement. Preserve World-dependent checks, owner-authenticated direct fund/unstake, SEP-50. Add chain-isolated route resolver and native starter Player XDR measurements. No production transport wiring, maximum-state proof, or size result yet. Verify CI before next experiment.

## Production Engine (Rules v3)
Verified CI #43: 48 tests, World 140,507 bytes (code 102,621, spec 26,299), 9,435 bytes above network cap. Starter Player XDR Farmer 3,120, Rancher 4,244, Chef 3,240, Craftsman 3,232 bytes. Reuse stateless Rules as Production Engine instead of seventh contract. Move animal care/feed/collect/project, bee care/production/project, breeding eligibility and timing, field environmental calculation and seven pure policy/read methods. World reads actual owned NFT state, computes trusted context flags, calls bound Rules v3, applies action-specific bounded stock/water/Coin and rank effects, saves atomically. No generic plan-apply API or untrusted user plan. No change to custody, escrow, Gno or token standard. World still stores aggregate Player; maximum-state tests remain outstanding. Require exact Rules v3 code hash at deployment. Native CI and WASM result pending; altered error precedence for invalid multiple conditions should be regression-reviewed. No testnet deployment.

## Typed command experiment
CI #44 passed 49 native tests, six builds; World 137,850 bytes (6,778 over verified cap), Rules v3 32,178 bytes. 78 repetitive player/participant mutation exports consolidated into one execute with 30 WorldCmd payload variants and four tagged success variants. Numeric opcodes group equal shapes to avoid repeating typed decoding. No batching, no generic raw Val setter, no global auth bypass; original domain auth checks and effects remain intact. Test callsites now invoke typed API directly (395 invocations), adapter routing map and automated JS route assertions added. No change to network cap, Gno, token standard or number of contracts. Optimized WASM and test outcomes pending. Existing single Player storage key preserved; do not centralize multi-player or escrow writes into an unsafe universal state save.

## Numeric dispatch and centralized Player codec
CI #45: 49 tests, 78 logical routes, World 137,628 B (code 106,758; spec 20,187; data 8,495); 6,556 B over cap. Numeric opcode groups now decode bounded exact-arity Vec<Val> with shared non-inlined type conversion, with original domain handlers unchanged. Player read/write/active/save boundaries are non-inlined; creation and starter writes share the codec without introducing extra ranking sync. Four scalar and four address getters consolidate to two. Source comments document storage, authorization, result/error and opcode invariants. Previous tagged command types are test-only; storage/cross-contract contracttype attributes retained. No bitmask or item-ID migration in this batch, no change to Gno or token standard. Native tests, WASM size and testnet deployment gate pending. Numeric ABI requires actual spec-aware ScVal transport before use.
