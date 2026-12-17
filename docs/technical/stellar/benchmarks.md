# Stellar — laporan benchmark populasi dan resource

Tanggal pengujian: 16 Desember 2026 (UTC). Sumber: [CI benchmark 49786301400](https://github.com/ntfound-dev/Growhaven/actions/runs/49786301400), [CI kontrak 49786301313](https://github.com/ntfound-dev/Growhaven/actions/runs/49786301313), commit [2199327](https://github.com/ntfound-dev/Growhaven/commit/21993273ef4bde495e46e8588d58aa6e9976dbdf). Kode benchmark: [player_scale.rs](../../../tools/tests/benchmarks/stellar/player_scale.rs).

## Hasil dan ruang lingkup

Pengujian menggunakan WASM teroptimasi pada host Soroban SDK 26, host baru untuk setiap transaksi dengan state ledger bersama di BTreeMap, empat profesi seimbang, otorisasi mock, Settlement/Review Disabled. Tidak ada transaksi blockchain atau XLM sungguhan. Semua lima upload dan deployment World beserta Ranking, Rules, Settlement dan Commerce berhasil dalam simulasi; binding terverifikasi. GROW tidak dideploy pada benchmark ini. CI kontrak terpisah membangun enam WASM, 54 tes native lulus dan satu benchmark panjang diabaikan secara sengaja.

| Populasi | Transaksi enrollment | Waktu | Status |
|---:|---:|---:|---|
| 1.000 | 2.000 | 32,205 s | Checkpoint lengkap lulus |
| 10.000 | 20.000 | 330,811 s | Checkpoint lengkap lulus |
| 70.200 | 140.400 | 2.397,411 s | Progres enrollment terakhir, bukan checkpoint lengkap |
| 100.000 | 200.000 | — | Belum tercapai |
| 500.000 | 1.000.000 | — | Belum tercapai |
| 1.000.000 | 2.000.000 | — | Belum tercapai |

Runner dihentikan oleh timeout 40 menit (exit 124), bukan panic kontrak. State ledger belum dipersistenkan ke artefak, sehingga progres 70.200 tidak bisa dilanjutkan dari run ini. Jangan mengklaim lulus 100K atau 1 juta, jumlah pemain serentak, atau TPS jaringan.

## Konfigurasi dan WASM

RPC Testnet pada ledger 6.279.441, protokol 30: CPU 400.000.000 per transaksi, CPU 580.000.000 per ledger, memori 41.943.040 B per transaksi, WASM 131.072 B, data entry 65.536 B, key 250 B. Tarif instruksi yang dibaca RPC adalah 3 stroops per 10.000 instruksi, bukan seluruh biaya transaksi. SDK host menggunakan batas CPU/memori ini dan batas resource SDK lain; model biaya dan semantik host tetap versi 26, bukan protokol 30.

| WASM | Byte |
|---|---:|
| World | 128.981 |
| GROW | 36.979 |
| Rules | 32.178 |
| Settlement | 12.603 |
| Commerce | 10.883 |
| Ranking | 9.380 |

Upload World memerlukan 100.339.310 instruksi, memori 13.009.060 B, write 129.084 B. Constructor World 3.786.529 instruksi. World tersisa 2.091 B ruang WASM.

## Resource terukur

| Metrik | 1K | 10K |
|---|---:|---:|
| CPU rerata create | 1.702.558 | 1.702.582 |
| CPU rerata starter | 8.525.184 | 10.553.551 |
| CPU puncak starter | 9.651.841 | 12.197.358 |
| Memori puncak starter (B) | 4.255.948 | 4.387.526 |
| Write puncak starter (B) | 10.452 | 11.764 |
| Write entries puncak starter | 28 | 32 |
| Total Player XDR saat enrollment (B) | 3.468.000 | 34.680.000 |
| Ledger entries setelah probe | 18.541 | 185.057 |

| Probe WASM, CPU instructions | 1K | 10K |
|---|---:|---:|
| Rank position | 2.602.495 | 3.217.259 |
| Rank top 25 | 25.269.412 | 34.055.048 |
| Rank tail 25 | 24.872.440 | 36.636.637 |
| Farmer plant | 3.207.898 | 3.207.898 |
| Farmer harvest | 3.886.480 | 4.159.778 |
| Rancher water | 3.057.907 | 3.057.907 |
| Rancher feed | 3.053.050 | 3.053.050 |
| Rancher collect | 3.845.472 | 4.133.126 |
| Chef start | 3.282.778 | 3.282.778 |
| Chef collect | 3.009.850 | 3.286.699 |
| Craftsman start | 3.423.581 | 3.423.581 |
| Craftsman collect | 3.142.481 | 3.419.482 |
| Order create | 3.087.467 | 3.105.574 |
| Order cancel | 2.885.087 | 2.885.087 |

Puncak starter di 10K menggunakan 3,05% CPU per transaksi Testnet; rank tail 25 menggunakan 9,16%. Produksi sederhana relatif stabil, ranking tumbuh; jangan ekstrapolasi keamanan atau biaya ke populasi besar tanpa pengukuran. Probe marketplace hanya create/cancel, bukan delivery settlement pada checkpoint ini.

## Biaya dan storage

SDK historis menghasilkan rata-rata create 75.485.046 stroops (7,5485 XLM) pada kedua checkpoint, starter 115.603.895 stroops (11,5604 XLM) pada 1K dan 122.148.873 stroops (12,2149 XLM) pada 10K. Total historis per pemain 19,1089 dan 19,7634 XLM. Angka tersebut **bukan quote biaya Testnet**, dan tidak boleh dipakai untuk menetapkan harga transaksi. SDK memakai tarif historis, rent mendominasi, ledger sequence simulasi tidak maju seperti jaringan, dan pencatatan snapshot/rent pada host baru perlu divalidasi. Contoh rank position 10K: 105.010.652 stroops, dengan 105.002.608 stroops dilaporkan sebagai persistent rent, meskipun write_entries=0. Audit accounting TTL, read-only query, dan footprint terhadap simulasi RPC diperlukan. Jangan menyimpulkan semua rent tersebut benar-benar ditagih.

Player XDR rata-rata starter 3.468 B. Proyeksi sederhana (bukan hasil tes) 100K = 346,8 MB; 500K = 1,734 GB; 1 juta = 3,468 GB. Tidak termasuk ledger key/framing, NFT, index, ranking, escrow, nonce, WASM, maupun pertumbuhan inventory. Write bytes kumulatif bukan ukuran storage tersimpan.

## Strategi lanjutan — usulan, belum diimplementasikan

1. Jadikan benchmark populasi panjang manual (workflow_dispatch) dan gunakan smoke 1K atau checkpoint 10K untuk pemeriksaan rutin. Jangan otomatis mengulang run 40 menit pada setiap commit.
2. Benchmark resumable: checkpoint setiap 10K–20K, simpan semua LedgerKey/LedgerEntry XDR dan TTL, ledger info, ID kontrak, hash WASM, konfigurasi resource, transaction sequence, agregat resource/fee, dan populasi terakhir yang selesai secara atomik. Gunakan file lokal dengan checksum atau database indexed (mis. SQLite) untuk mencegah seluruh state memenuhi RAM. Resume harus menolak hash, schema, network config atau invariant yang tidak cocok. Simpan sebelum timeout dengan penghentian terencana; jangan mengandalkan upload setelah hard timeout. Pengujian resume wajib membandingkan state dan hasil terhadap run tanpa jeda. Tidak ada snapshot tersimpan pada run saat ini.
3. Untuk pengujian cepat pada skala 100K–1M, gunakan fixture ledger/ranking deterministik yang dibangun offline dan divalidasi terhadap hasil enrollment nyata pada 1K/10K. Jalankan actual WASM untuk rank position, top/tail, update, produksi, order dan kasus batas. Laporkan sebagai synthetic state benchmark, **bukan** bukti bahwa satu juta pendaftaran berhasil. Jangan menggabungkan shard independen seolah-olah satu global ranking.
4. Optimasi harness: hindari query Player pada setiap enrollment jika tidak diperlukan; gunakan sampel per profesi dan tetap periksa invariant checkpoint. Reuse module cache hanya melalui API host yang sesuai, ukur cold vs warm, jangan menyembunyikan biaya. Ini perubahan alat uji, bukan perubahan gameplay.
5. Validasi biaya melalui RPC simulateTransaction pada kontrak Testnet yang sudah dideploy, catat minResourceFee, inclusion fee, auth/footprint, TTL dan ledger. Jangan membanjiri public RPC dengan satu juta transaksi.

Pada laju terakhir (70.200/2.397,411 s), perkiraan linear host sekitar 57 menit untuk 100K, 4,74 jam untuk 500K, 9,49 jam untuk 1M; tidak menjamin skala atau biaya CI, karena operasi ranking, storage, RAM dan I/O dapat berubah. Menambah timeout saja tidak hemat CI. Prioritas sekarang adalah mempertahankan bukti 1K/10K dan melakukan sampling resource untuk skala besar, kemudian resume penuh bila diperlukan.

## Status rilis

54 tes native dan ukuran enam WASM lulus; 1K dan 10K benchmark lengkap, enrollment 70.200 sebelum timeout. Tidak ada bukti deployment Testnet nyata, signature wallet, audit eksternal, keamanan mainnet, atau throughput produksi. Jangan mengaktifkan conversion/reward real-value sebelum audit Sybil, custody, biaya dan recovery selesai. Gno tidak berubah.


## Verifikasi biaya aktual setelah deployment

Run [49925789707](https://github.com/ntfound-dev/Growhaven/actions/runs/49925789707) mengonfirmasi 19 transaksi Testnet dan 53 pemeriksaan, total charged fee 5,6894711 XLM Testnet. Lihat [laporan on-chain](testnet-verification.md). Ini sampel empat akun, bukan benchmark populasi besar; hasil historis di atas tetap dipertahankan.
