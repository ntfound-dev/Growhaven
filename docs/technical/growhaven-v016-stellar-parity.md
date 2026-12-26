# Kesetaraan Gno V0.1.6 Unified dan Stellar — validasi Tahap 1

Baseline source: `6ad63e7e8e75c5ad07b07e1536f1a4b84fdcab52` (`main`).  
Acuan gameplay: **Gno V0.1.6 Unified**. V0.1.3 tetap rute produksi Gno dan tidak diubah.  
Paket audit yang divalidasi: `audit-growhaven-v016.zip`.

Kesetaraan diukur pada aturan gameplay, ekonomi, keamanan, hak pemain, siklus produksi, kepemilikan aset, dan hasil perubahan state. Fungsi Gno tidak wajib disalin menjadi opcode Stellar baru.

## 1. Isi paket audit

Seluruh berkas paket telah diekstrak dan dibaca:

| Berkas | Isi |
|---|---|
| `RINGKASAN.md` | Metode audit, keputusan operasi terkunci, prioritas validasi |
| `matriks.csv` | 212 deklarasi V016 berparameter realm |
| `inventaris.csv` | 483 ekspor V016 + 8 callback V013 |
| `opcode.csv` | 78 rute `World.execute` |
| `resep.csv` | 24 resep Chef + 29 resep Craftsman |
| `tanaman.csv` | 14 tanaman Farmer |
| `starter.csv` | Paket starter empat profesi |
| `breeding.csv` | Parameter breeding hen/cow |
| `v013-manifest.json` / `v016-manifest.json` | Hash rakitan lokal, `broadcast_authorized=false` |
| `stellar-getters-ledger-6387326.txt` | Snapshot getter Testnet terdahulu |

Header CSV memakai BOM UTF-8 pada kolom pertama. Tidak ada baris header duplikat di dalam berkas. Salinan kerja di `docs/technical/` memakai UTF-8 tanpa BOM dan satu header.

## 2. Verifikasi ulang terhadap source `6ad63e7e`

Rakitan lokal `tools/release/prepare/prepare-unified-economy-release.py` menghasilkan namespace `growhaven_v0_1_6`. Hash SHA-256 seluruh berkas rakitan **cocok** dengan `v016-manifest.json` pada paket audit.

| Ukuran | Klaim audit | Hasil verifikasi |
|---|---:|---:|
| Ekspor publik Gno V0.1.6 | 483 | 483 nama unik dari rakitan |
| Dengan parameter realm | 212 | 212 |
| Tanpa parameter realm | 271 | 271 |
| Opcode Stellar baseline | 78 | 78 rute `packages/wallet/stellar/commands.mjs` dan `opcode.csv` |
| Padanan sebagian | 128 | 128 pada 212 fungsi realm |
| Tanpa padanan langsung | 60 | 60 |
| Kendala konfigurasi | 11 | 11 (`Diblokir konfigurasi`) |

Status Stellar lain pada 212 fungsi realm: Delegasi ditolak 4, Tidak perlu ditiru 4, Digabung 3, Berbeda API 2. Jumlah 128+60+11+4+4+3+2 = 212.

Getter Stellar ledger 6387326 tetap: reviewer, treasury, dan custody kosong; konversi nonaktif. Snapshot itu tidak diulang sebagai bukti deployment baru.

## 3. Klasifikasi 483 fungsi V0.1.6

Setiap ekspor V016 masuk tepat satu dari delapan kategori. Fungsi tanpa padanan langsung **tidak** otomatis membutuhkan opcode baru.

| # | Kategori | Jumlah |
|---|---|---:|
| 1 | Gameplay aktif | 111 |
| 2 | Gameplay bersyarat | 57 |
| 3 | Administratif | 6 |
| 4 | Getter atau query | 271 |
| 5 | Internal atau callback | 0 pada 483 ekspor V016 |
| 6 | Legacy | 13 |
| 7 | Sengaja dinonaktifkan | 7 |
| 8 | Sudah tercakup oleh implementasi alternatif Stellar | 18 |
| | **Total V0.1.6** | **483** |

Kategori 5 berlaku pada 8 callback V0.1.3 yang tidak lagi diekspor (`MarketDebitConversion`, `MarketDeliverCommodity`, `MarketReserveOrder`, `MarketReleaseOrder`, `MarketDeliverOrder`, `MarketDeliverNFT`, `MarketServeCafe`, `MarketRepairTool`). V0.1.6 memindahkan settlement itu ke helper internal.

### Aturan klasifikasi

1. **Gameplay aktif** — aksi pemain dengan padanan Stellar yang codec-nya aktif; kesetaraan state masih diuji per jalur.
2. **Gameplay bersyarat** — jalur GROW, batch, kendaraan, dekorasi, kunjungan, atau aksi yang bergantung konfigurasi/aset.
3. **Administratif** — `InitializeMarket`, compact reward, finalisasi papan, expiry massal, `RecordReferralReview`.
4. **Getter atau query** — 271 deklarasi tanpa realm.
5. **Internal atau callback** — hanya callback V0.1.3 yang sudah tidak diekspor.
6. **Legacy** — `ConvertCoin`, `ServeCafeNPC`, dan jalur `animalSlots` / tanam lama yang dibatasi.
7. **Sengaja dinonaktifkan** — konversi, pendanaan konversi, checkout pack, ganti profesi, bisnis kedua.
8. **Sudah tercakup alternatif Stellar** — Claim/SelectProfession digabung ke `start_profession`; alias kosmetik/transfer; delegasi NFT ditolak; `CompleteQuest` hanya lewat permintaan NPC harian.

Matriks lengkap: [growhaven-v016-stellar-parity-matrix.csv](growhaven-v016-stellar-parity-matrix.csv).  
Inventaris + kategori: [growhaven-v016-inventaris.csv](growhaven-v016-inventaris.csv).

## 4. Tabel dasar yang sudah cocok pada baseline

- 14 tanaman: benih, durasi, dan hasil dasar cocok (`tanaman.csv`).
- 24 resep Chef: durasi dan bahan cocok.
- Starter empat profesi: barang cocok.
- Breeding hen/cow: durasi, cooldown, pertumbuhan, Coin, dan bahan cocok pada parameter dasar.

Gap katalog baseline: resep Craftsman `hammer`, `saw`, `anvil`, dan `tool` tidak ada di tabel Stellar. Tiga NFT starter tidak menggantikan hak produksi ulang.

## 5. Operasi yang tetap tertutup

Jangan aktifkan: `convert_coin`, `buy_cosmetic_pack`, `buy_productive_pack`, ganti profesi, bisnis kedua, `ConvertCoin` legacy, `ServeCafeNPC` langsung, approval NFT (`approve` / `approve_for_all` / `transfer_from`).

Jangan ganti transaksi GROW dengan Coin. Jalur Cafe GROW, repair GROW, komoditas GROW, dan order GROW tetap tanpa padanan sampai token, treasury, dan custody disetujui.

## 6. Implementasi Tahap 2 pada run ini

Opcode baru (tidak menomori ulang rute lama):

| Rute | Opcode |
|---|---:|
| `gather_wood` | 2316 |
| `equip_tool` | 1556 |
| `unequip_tool` | 1557 |
| `field_batch` | 7937 |
| `start_job_batch` | 7938 |
| `finish_job_batch` | 7939 |

Katalog Rules sekarang memuat 24 resep Chef dan 29 resep Craftsman, termasuk `tool`, `hammer`, `saw`, dan `anvil`. Batch menolak lebih dari tiga pilihan dan tidak dipecah menjadi transaksi terpisah. `ServeCafeNPC` ditolak di adapter. Equip disimpan di kunci terpisah agar XDR `Player` lama tetap terbaca.

Pengujian lokal: 48 tes native World lulus (1 benchmark diabaikan), rute JS 84, tes adapter/katalog/transport, dan tes katalog V016. WASM World teroptimasi 130089 byte (sisa 983 byte di bawah 131072). Tidak ada deployment.

## 7. Kelanjutan kendaraan, GROW, dan differential

Kendaraan mengikuti `VehicleTerms` Gno `v1|8|4|10|5|10`. Listing Coin memakai nonce World yang sama dengan NFT lain. GROW memakai allowance exact ke Settlement, snapshot listing/order/offer, dan escrow vault. Konversi serta pack tetap tertutup.

Opcode baru tidak menomori ulang rute lama: `craft_vehicle` 2319, `repair_vehicle` 2320, listing/order/jasa GROW 8961–10497. Klien publik menolak GROW sampai treasury live dikonfigurasi.

## 8. Dokumen terkait

- [Backlog implementasi terurut](growhaven-v016-implementation-backlog.md)
- [Opcode baseline](growhaven-v016-opcode-baseline.csv)
- [Hitungan verifikasi](growhaven-v016-parity-counts.json)
