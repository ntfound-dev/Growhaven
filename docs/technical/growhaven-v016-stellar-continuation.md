# Kelanjutan kesetaraan Gno V0.1.6 → Stellar

Acuan gameplay: Gno V0.1.6 Unified. Tidak ada deployment, migrasi Testnet, atau aktivasi token live pada run ini.

## Ukuran WASM kandidat

Batas kontrak: 131072 byte.

| Artefak | Byte | Sisa |
|---|---:|---:|
| World `growhaven_stellar.wasm` | 131010 | 62 |
| Commerce | lihat build lokal | di bawah batas |
| Settlement | lihat build lokal | di bawah batas |
| Rules | 31345 | 99727 |
| Ranking | 9230 | 121842 |
| GROW token | 37375 | 93697 |

World sebelumnya 130089 byte setelah Tahap 2. Penambahan opcode dan helper sempat melewati batas. Yang muat tanpa menghapus fitur Tahap 2:

- opcode `rename_character` 8193, cooldown 30 hari, indeks nama kanonik
- `commerce_stock` hanya untuk Commerce terikat; pemain tidak dapat memanggilnya untuk mengubah inventori orang lain tanpa auth Commerce
- catatan listing/order/offer GROW dan state kunjungan/leisure/kendaraan disiapkan di Commerce
- Settlement menambah `hold` dan `payout` yang hanya World/Commerce terikat yang boleh memakai setelah jalur GROW dibuka

Sisa 62 byte tidak cukup untuk opcode discard, recover, leisure, furniture, kendaraan, atau settlement GROW di World. Adapter menolak aksi itu dengan status tertutup. Tidak ada UI Stellar baru.

## Yang tetap tertutup

- `convert_coin`, `buy_cosmetic_pack`, `buy_productive_pack`
- staking publik, klaim stake harian, referral sampai reviewer ditetapkan
- pasar GROW, order GROW, Cafe GROW, repair GROW sampai treasury dan custody dikonfigurasi
- Coin dan barter tidak menggantikan jalur GROW
- rotasi harian Craftsman tetap `parts`/`furniture`; `fence` adalah NFT dan tidak dijual sebagai stok
- Auto-sign publik tetap nonaktif; sesi lab tetap 20/30/60 menit, opcode 3073, Rest/Sleep/Drink

## Konfigurasi yang belum tersedia

1. Token GROW, treasury, dan custody live.
2. Reviewer referral Stellar. Alamat Gno tidak dipakai.
3. Keputusan fence NFT pada permintaan harian Craftsman.
4. Migrasi atau penggantian WASM Testnet.
5. Penerimaan Auto-sign profil G.

## Bukti tes lokal

- `cargo test --locked --manifest-path contracts/stellar/Cargo.toml --workspace`
- `node contracts/stellar/tools/command_routes.test.mjs` → 85 rute
- `node tools/tests/wallet/stellar-action-catalog.mjs`
- `npm run test:contracts`

Tidak ada transaksi Testnet atau mainnet yang dikirim.
