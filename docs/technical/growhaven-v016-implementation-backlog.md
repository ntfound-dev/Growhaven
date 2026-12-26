# Backlog implementasi kesetaraan Stellar terhadap Gno V0.1.6

Urutan mengikuti dependensi, risiko terhadap aset/ekonomi, lalu prioritas gameplay. Item yang membutuhkan keputusan kebijakan, migrasi, atau aktivasi token dihentikan sampai ada persetujuan.

Baseline run ini: `406895ae`. Acuan: Gno V0.1.6 Unified.

## Selesai pada kandidat lokal

| ID | Item | Status |
|---|---|---|
| 2.x | Empat profesi, batch, equip, gather wood | Selesai pada PR sebelumnya |
| 4 | Kendaraan NFT craft/repair/listing/transfer | Diimplementasikan di Commerce + NFT World |
| 5 | GROW listing, order escrow, Cafe, repair, custody lokal | Diimplementasikan; klien publik tetap disabled |
| 8 | Staking, unstake, daily reward, period close | Jalur kontrak + tes lokal; publik tetap gated |
| 8b | Differential Gno vs Stellar | Tes konstanta, opcode, dan state native |

## Masih membutuhkan persetujuan

1. Aktivasi token GROW / treasury / settlement live.
2. Rotasi harian Craftsman `fence` karena fence Stellar adalah NFT.
3. Perubahan skema `Player` atau migrasi Testnet.
4. Deployment atau penggantian WASM Testnet.
5. Auto-sign profil G dan identitas reviewer Stellar.
6. Referral publik.

## Yang tidak dikerjakan

- Frontend atau UI khusus Stellar.
- Perubahan routing produksi Gno V0.1.3.
- Pengaktifan fitur yang V0.1.6 tutup.
- Penghapusan fitur existing demi ukuran WASM.
- Mainnet.
