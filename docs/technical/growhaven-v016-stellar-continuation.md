# Kelanjutan kesetaraan Gno V0.1.6 → Stellar

Acuan gameplay: Gno V0.1.6 Unified. Tidak ada deployment, migrasi Testnet, atau aktivasi token live.

## Modularisasi

`World.execute` tetap ABI publik. Opcode Cafe dan aksi V016 yang tidak muat diteruskan ke Commerce. World mengirim snapshot `Player`, Commerce mengembalikan snapshot, lalu World menyimpan setelah memeriksa identitas. Commerce tidak memanggil balik World, karena Soroban menolak reentrancy.

Cafe budget pindah ke Commerce. Batas NPC memakai plafon harga lokal yang tidak lebih longgar dari harga menu uji; kapasitas kursi memakai `facility_slots` dan meja Cafe.

## Ukuran WASM

| Kontrak | Byte | Sisa terhadap 131072 |
|---|---:|---:|
| World | 130078 | 994 |
| Commerce | 53820 | 77252 |
| Settlement | 12993 | 118079 |
| Rules | 31345 | 99727 |
| Ranking | 9230 | 121842 |
| GROW | 37375 | 93697 |

## Aktif pada kandidat ini

- Rename karakter
- Discard stok, RecoverCapital, Leisure, izin kunjungan, dekorasi furnitur, quest musiman
- Cafe Coin melalui Commerce
- Opcode World lama tetap di World

## Masih tertutup

- Kendaraan NFT
- Listing, order, Cafe, dan repair GROW sampai treasury/custody live dikonfigurasi
- `convert_coin`, pack GROW, staking publik, referral
- Coin dan barter tidak menggantikan GROW
- Rotasi harian Craftsman tetap tanpa `fence` NFT
- Auto-sign publik tetap nonaktif

## Tes lokal

```sh
cargo test --locked --manifest-path contracts/stellar/Cargo.toml --workspace
cd contracts/stellar && stellar contract build --locked --optimize
node contracts/stellar/tools/command_routes.test.mjs
node tools/tests/wallet/stellar-action-catalog.mjs
npm run test:contracts
```

Hasil run ini: workspace Rust lulus, 91 rute, katalog aksi lulus, `test:contracts` 26/26.
