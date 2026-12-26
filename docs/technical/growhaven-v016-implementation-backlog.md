# Backlog implementasi kesetaraan Stellar terhadap Gno V0.1.6

Urutan mengikuti dependensi, risiko terhadap aset/ekonomi, lalu prioritas gameplay. Item yang membutuhkan keputusan kebijakan, migrasi, atau aktivasi token dihentikan sampai ada persetujuan.

Baseline: `6ad63e7e`. Acuan: Gno V0.1.6 Unified. Batas World saat ini 127137 / 131072 byte.

## Tahap 2 — Empat profesi (prioritas run ini)

Dependensi: katalog Rules, opcode World, adapter bersama, tanpa UI baru.

| ID | Item | Risiko | Status run ini |
|---|---|---|---|
| 2.1 | Farmer: 14 tanaman (katalog sudah cocok) | Rendah | Diverifikasi |
| 2.2 | Farmer: batch atomik mask, maksimum 3 plot | Sedang (atomisitas, kapasitas) | Diimplementasikan (`field_batch`) |
| 2.3 | Rancher: sapi/ayam/lebah + breeding NFT; tolak `animalSlots` | Sedang | Jalur NFT tetap; regresi native lulus |
| 2.4 | Chef: 24 resep (katalog sudah cocok) | Rendah | Diverifikasi |
| 2.5 | Chef: Cafe Coin + tiket NPC; tolak `ServeCafeNPC` langsung | Rendah | Adapter menolak panggilan langsung |
| 2.6 | Chef/Craftsman: Cafe GROW dan repair GROW | Tinggi (token/treasury) | **Ditahan — persetujuan** |
| 2.7 | Craftsman: 29 resep termasuk `hammer`/`saw`/`anvil`/`tool` | Sedang (ukuran WASM Rules) | Diimplementasikan |
| 2.8 | Craftsman: `GatherWood` +2 wood, cooldown, kapasitas | Sedang | Diimplementasikan tanpa kendaraan |
| 2.9 | Equip/unequip alat profesional; manfaat hanya jika equipped | Sedang (hak listing/transfer) | Diimplementasikan, kunci terpisah |
| 2.10 | Rotasi harian Craftsman `parts/fence/furniture` | Tinggi | **Ditahan — fence NFT tidak bisa dijual sebagai stok** |
| 2.11 | Repair Coin workshop | Sedang | Sudah ada; GROW terpisah |

## Tahap 3 — Batch dan kapasitas lanjutan

- Batch Farmer water/harvest/fertilize/spray/treat setelah 2.2 stabil.
- Jangan pecah mask menjadi beberapa transaksi berbayar.
- Ukur CPU/memori batch 3 slot pada Player starter dan lahan diperluas.

## Tahap 4 — Ekonomi Coin pasar dan NPC

- `DiscardStock`, `RecoverCapital`, `RenameCharacter`.
- Kuota NPC dan harga `tool`.
- Jangan membuka konversi Coin→GROW.

## Tahap 5 — GROW settlement

Membutuhkan token persisten, treasury, custody, dan kebijakan fee. Termasuk Cafe GROW, repair GROW, komoditas, order, NFT GROW.

**Berhenti sampai persetujuan.** Coin dan barter tidak menggantikan jalur ini.

## Tahap 6 — Aset lanjutan

- Kendaraan NFT (`CraftVehicle`, listing, repair, transfer).
- Dekorasi `PlaceDecoration` / `RemoveDecoration`.
- `EquipTool` / `RepairTool` legacy stok, jika masih menjadi hak V016 setelah NFT.

## Tahap 7 — Sosial, kunjungan, quest

- `SetVisitPermission`, `Leisure`, `CompleteSeasonalQuest`.
- Referral tetap terkunci sampai reviewer Stellar ditetapkan. Jangan memakai alamat Gno.

## Tahap 8 — Hadiah harian, staking, compact ledger

- Compact daily/stake.
- Staking dan klaim stake tetap terkunci sampai custody terverifikasi.
- Kebijakan alokasi harian dan ketahanan Sybil masih terbuka.

## Item yang membutuhkan persetujuan

1. Aktivasi token GROW / treasury / settlement untuk Cafe, repair, pasar, dan konversi.
2. Rotasi harian Craftsman yang meminta `fence` sementara fence Stellar adalah NFT dan `market` menolak item `fence`.
3. Perubahan skema `Player` atau migrasi Testnet. Run ini menyimpan equip dan cooldown kayu di kunci terpisah agar XDR Player lama tetap terbaca.
4. Deployment atau penggantian WASM Testnet.
5. Auto-sign profil G dan identitas reviewer Stellar.
6. Kendaraan, dekorasi, dan pemulihan modal, karena mengubah suplai atau hak kunjungan.

## Yang tidak dikerjakan

- Frontend atau UI khusus Stellar.
- Perubahan routing produksi Gno V0.1.3.
- Pengaktifan fitur yang V0.1.6 tutup.
- Penghapusan fitur existing demi ukuran WASM atau kelulusan tes.
- Mainnet.
