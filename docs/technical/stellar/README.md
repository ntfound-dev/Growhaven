# Dokumentasi Stellar / Soroban

Growhaven memiliki lima kontrak gameplay ter-deploy di Stellar Testnet, dengan 19 transaksi nyata dan 53 pemeriksaan smoke lulus. TGROW belum dideploy; integrasi wallet browser dan frontend belum selesai. Dokumentasi ini khusus Stellar, bukan Gno.land.

## Mulai di sini

- [Status rilis dan alamat kontrak](current-status.md) — contract ID, network, bukti CI dan batas cakupan.
- [Arsitektur dan integrasi](architecture.md) — enam modul, ABI, pemisahan jaringan.
- [Deployment Testnet](deploy-testnet.md) — CI, manual, recovery dan TGROW.
- [Verifikasi gameplay on-chain](testnet-verification.md) — receipt, CPU simulasi dan biaya aktual.
- [Benchmark populasi dan resource](benchmarks.md) — 1K/10K, timeout 70.200, strategi lanjutan.
- [Panduan reviewer Full Orbit](review.md) — bukti yang tersedia dan syarat yang belum terpenuhi.

## Referensi dekat kode

- [Workspace Rust dan build](../../../contracts/stellar/README.md) — catatan pengembangan historis; status rilis mengikuti dokumen di atas.
- [ABI dan opcode](../../../contracts/stellar/ABI.md)
- [Arsitektur kontrak](../../../contracts/stellar/ARCHITECTURE.md)
- [Audit keamanan](../../../contracts/stellar/AUDIT.md)
- [Audit ukuran WASM](../../../contracts/stellar/SIZE_AUDIT.md)
- [Adapter wallet dan transport Stellar](../../../packages/wallet/stellar/README.md) — kandidat terpisah; belum diaktifkan di browser

[Kembali ke dokumentasi proyek](../../README.md)
