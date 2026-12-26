# Kelanjutan kesetaraan Gno V0.1.6 → Stellar

Acuan gameplay: Gno V0.1.6 Unified. Run ini men-deploy dunia Testnet baru (clean state) setelah persetujuan pemilik repo.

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
| Session policy | 13223 | 117849 |
| Session account | 30106 | 100966 |
| Session verifier | 1156 | 129916 |

## Aktif pada Testnet V0.1.6

- Kontrak baru: World `CDC2YBMRZXTPPHF4MAVF6FAVXFPGBIJLG23Z3VKOGY6AIXMNUA46JJA6`
- Token TGROW `CBVOES6WGLAESPZU3LISCI2PO7U5PWEBNPZBFGPVVNYIKSYY5ZTQLKFM` + treasury `GCUKOHOMXAK4UJYRWZ6JDNIPJN2SL4R6SLHCD7NFHWUTRR7Y464CFBHB`
- Settlement `TokenTreasury`: Cafe GROW, repair GROW, listing, escrow, staking
- Referral: registrasi publik, reviewer terpasang, `qualify_referral` dan `claim_referral_cosmetic` aktif
- Auto-sign publik 20/30/60 untuk Smart Account; karakter G klasik tetap persetujuan manual
- Rotasi harian Craftsman hanya `parts`/`furniture`

## Tetap tertutup

- `convert_coin`, `buy_cosmetic_pack`, `buy_productive_pack`, ganti profesi, bisnis kedua, jalur legacy
- Mainnet, bridge, dan perubahan routing produksi Gno V0.1.3
- Satu frontend dan adapter; tidak ada UI Stellar baru

## Tes lokal

```sh
cargo test --locked --manifest-path contracts/stellar/Cargo.toml --workspace
cargo test --locked --manifest-path labs/stellar-session-policy/Cargo.toml --workspace
cd contracts/stellar && stellar contract build --locked --optimize
node contracts/stellar/tools/command_routes.test.mjs
node tools/tests/wallet/stellar-action-catalog.mjs
npm run test:contracts
```

Hasil run ini: workspace Rust lulus (World 54 tes, 1 benchmark diabaikan), sesi 7 tes, 106 rute, katalog 103 perintah aktif, `test:contracts` 27/27. Hash on-chain cocok, konversi tetap nonaktif, treasury dan reviewer terikat.
