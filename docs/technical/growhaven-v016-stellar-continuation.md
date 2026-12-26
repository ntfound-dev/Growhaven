# Kelanjutan kesetaraan Gno V0.1.6 → Stellar

Acuan gameplay: Gno V0.1.6 Unified. Tidak ada deployment, migrasi Testnet, atau aktivasi token live.

## Modularisasi

`World.execute` tetap ABI publik. Opcode Cafe, kendaraan, dan GROW yang tidak muat diteruskan ke Commerce. World mengirim snapshot `Player`, Commerce mengembalikan snapshot, lalu World menyimpan setelah memeriksa identitas. Commerce memanggil Settlement untuk token GROW, bukan World, karena Soroban menolak reentrancy.

Kendaraan adalah NFT World kelas `Vehicle`. Charge, listing Coin, transfer, dan pembakaran charge terakhir mengikuti aturan Gno: 8 wood + 4 parts, 10 charge, repair +5 pada 1–5 charge, GatherWood 50 detik tanpa penumpukan alat.

## Ukuran WASM teroptimasi

| Kontrak | Byte | Sisa terhadap 131072 |
|---|---:|---:|
| World | 130849 | 223 |
| Commerce | 69581 | 61491 |
| Settlement | 14614 | 116458 |
| Rules | 31345 | 99727 |
| Ranking | 9230 | 121842 |
| GROW | 37375 | 93697 |

## Aktif pada kandidat ini

- Kendaraan NFT: craft, repair, listing Coin, transfer, charge GatherWood
- GROW lokal dengan token + treasury uji: listing komoditas, order escrow, Cafe GROW, repair GROW, listing NFT GROW
- Staking, unstake, hadiah harian stake, dan penutupan periode di kontrak + tes native
- Smart Account / auto-sign: durasi 20/30/60, identitas, replay, pencabutan
- Satu frontend dan adapter; tidak ada UI Stellar baru

## Tetap tertutup

- `convert_coin`, `buy_cosmetic_pack`, `buy_productive_pack`, ganti profesi, bisnis kedua, jalur legacy
- Aktivasi treasury/token live, staking publik, referral, Auto-sign publik
- Coin dan barter tidak menggantikan GROW
- Konfigurasi live token/treasury belum tersedia; tes memakai `StakeConfig::TokenTreasury`

## Tes lokal

```sh
cargo test --locked --manifest-path contracts/stellar/Cargo.toml --workspace
cd contracts/stellar && stellar contract build --locked --optimize
node contracts/stellar/tools/command_routes.test.mjs
node tools/tests/wallet/stellar-action-catalog.mjs
npm run test:contracts
```

Hasil run ini: workspace Rust lulus (World 53 tes, 1 benchmark diabaikan), 106 rute, katalog 99 perintah aktif, `test:contracts` 27/27, sesi 3/3.
