# Backlog implementasi kesetaraan Stellar terhadap Gno V0.1.6

Urutan mengikuti dependensi, risiko terhadap aset/ekonomi, lalu prioritas gameplay.

Baseline run sebelumnya: `faafa886`. Acuan: Gno V0.1.6 Unified.

## Selesai pada run ini

| ID | Item | Status |
|---|---|---|
| 1 | Token GROW uji + treasury Testnet + settlement TokenTreasury | Terdeploy dan terverifikasi |
| 2 | Staking, klaim stake harian, referral, Auto-sign publik 20/30/60 | Aktif di Testnet dengan gerbang keamanan sesi |
| 4 | Deployment WASM V0.1.6 ke Testnet (clean state) | Lima modul gameplay + TGROW + policy/verifier |
| 5 | Rotasi harian Craftsman tanpa `fence` | Kontrak + tes native |

## Tetap tertutup sesuai V0.1.6

1. `convert_coin`, pack GROW, ganti profesi, bisnis kedua, jalur legacy.
2. Compact ledger administratif di luar penutupan periode yang sudah ada.

## Yang tidak dikerjakan

- Frontend atau UI khusus Stellar.
- Perubahan routing produksi Gno V0.1.3.
- Pengaktifan fitur yang V0.1.6 tutup.
- Penghapusan fitur existing demi ukuran WASM.
- Mainnet.
