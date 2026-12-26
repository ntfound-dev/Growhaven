# Backlog implementasi kesetaraan Stellar terhadap Gno V0.1.6

Urutan mengikuti dependensi, risiko terhadap aset/ekonomi, lalu prioritas gameplay. Item yang membutuhkan keputusan kebijakan, migrasi, atau aktivasi token live dihentikan sampai ada persetujuan.

Baseline run ini: `406895ae`. Acuan: Gno V0.1.6 Unified.

## Selesai pada run ini

| ID | Item | Status |
|---|---|---|
| 3 | Settlement GROW lokal: Cafe, repair, komoditas, order escrow, NFT GROW, allowance, custody | Kontrak + tes native dengan token nyata |
| 4 | Kendaraan NFT craft/repair/listing/transfer/charge | Diimplementasikan |
| 5 | Smart Account 20/30/60, identitas, replay, cabut sesi | Tes kebijakan dilengkapi |
| 8 | Differential Gno vs Stellar + suite penuh | Ditambahkan dan dijalankan |

## Masih tertahan persetujuan / konfigurasi live

1. Aktivasi token GROW persisten, treasury, dan custody Testnet.
2. Staking publik, klaim stake harian, referral, Auto-sign publik.
3. `convert_coin`, pack GROW, ganti profesi, bisnis kedua.
4. Deployment atau penggantian WASM Testnet.
5. Rotasi harian Craftsman yang meminta `fence` sebagai stok.
6. Compact ledger administratif di luar penutupan periode yang sudah ada.

## Yang tidak dikerjakan

- Frontend atau UI khusus Stellar.
- Perubahan routing produksi Gno V0.1.3.
- Pengaktifan fitur yang V0.1.6 tutup.
- Penghapusan fitur existing demi ukuran WASM.
- Mainnet.
