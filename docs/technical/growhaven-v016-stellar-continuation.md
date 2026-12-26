# Kelanjutan kesetaraan Gno V0.1.6 → Stellar

Acuan gameplay: Gno V0.1.6 Unified. Tidak ada deployment, migrasi Testnet, atau aktivasi token live.

## Modularisasi

`World.execute` tetap ABI publik. Cafe, kendaraan, listing/order/jasa GROW, dan aksi V016 yang tidak muat diteruskan ke Commerce. World mengirim snapshot `Player`, Commerce mengembalikan snapshot, lalu World menyimpan setelah memeriksa identitas. Commerce tidak memanggil balik World. Settlement menerima pembayaran GROW hanya dari World atau Commerce yang diikat saat konstruksi.

Kendaraan adalah NFT World (`AssetClass::Vehicle`). Commerce menyimpan muatan, kunci listing, dan cooldown kayu. Craft memakai 8 wood + 4 parts, 10 muatan. GatherWood memakai 1 muatan, durasi 50 detik, muatan terakhir membakar NFT. Repair menambah 5 muatan jika sisa 1–5.

## Ukuran WASM kandidat lokal

| Kontrak | Byte | Sisa terhadap 131072 |
|---|---:|---:|
| World | 131019 | 53 |
| Commerce | 71686 | 59386 |
| Settlement | 14420 | 116652 |
| Rules | 31345 | 99727 |
| Ranking | 9230 | 121842 |
| GROW | 37375 | 93697 |

## Aktif pada kandidat lokal ini

- Kendaraan NFT: craft, repair, gather dengan cart, listing Coin, transfer
- GROW lokal dengan token/treasury uji: listing komoditas, order escrow, Cafe GROW, repair GROW, NFT GROW
- Staking/unstake/daily reward/period close tetap pada jalur kontrak yang sudah ada
- Opcode World lama tidak dinomori ulang

## Masih tertutup di klien publik / Testnet live

- `convert_coin`, `buy_cosmetic_pack`, `buy_productive_pack`, pergantian profesi, bisnis kedua, jalur legacy
- GROW publik sampai token, treasury, dan custody live dikonfigurasi
- Auto-sign publik
- Coin dan barter tidak menggantikan GROW

## Tes lokal

```sh
cargo test --locked --manifest-path contracts/stellar/Cargo.toml --workspace
cd contracts/stellar && stellar contract build --locked --optimize
node contracts/stellar/tools/command_routes.test.mjs
node tools/tests/wallet/stellar-action-catalog.mjs
npm run test:contracts
```

Hasil run ini: workspace Rust lulus (51 tes World), 106 rute, katalog aksi lulus, `test:contracts` 27/27, sesi 20/30/60 lulus.
