# Status rilis Stellar Testnet

Diperbarui 17 Desember 2026 (WITA). Ini bukti deployment dan transaksi nyata di Testnet, bukan klaim integrasi browser atau mainnet.

| Tahap | Status | Bukti |
|---|---|---|
| Rust native, ABI, enam ukuran WASM | 54 tes lulus | [CI 49786301313](https://github.com/ntfound-dev/Growhaven/actions/runs/49786301313) |
| Benchmark populasi | 1K/10K lengkap; progres 70.200 sebelum timeout | [Laporan](benchmarks.md) |
| Deployment gameplay | Lima kontrak dan binding terverifikasi | [CI 49802669796](https://github.com/ntfound-dev/Growhaven/actions/runs/49802669796) |
| Gameplay bertanda tangan | 19 transaksi SUCCESS, 53 pemeriksaan lulus | [CI 49925789707](https://github.com/ntfound-dev/Growhaven/actions/runs/49925789707), [laporan](testnet-verification.md) |
| TGROW | Belum dideploy; dua otoritas permanen diperlukan | [Panduan](deploy-testnet.md#tgrow-deployment-terpisah) |
| Browser wallet, frontend, auto-sign | Belum terverifikasi; integrasi masih diperlukan | [Arsitektur](architecture.md) |
| Mainnet, audit eksternal, bridge | Belum disetujui atau dibuktikan | [Audit](../../../contracts/stellar/AUDIT.md) |

## Alamat kontrak

Network: Stellar Testnet. RPC: https://soroban-testnet.stellar.org. Passphrase: `Test SDF Network ; September 2015`. Deployment selesai 16 Desember 2026, 13:02 UTC (21:02 WITA). Source WASM: [2199327](https://github.com/ntfound-dev/Growhaven/commit/21993273ef4bde495e46e8588d58aa6e9976dbdf). Settlement dan Review Disabled.

| Modul | Contract ID / explorer | WASM (B) |
|---|---|---:|
| World | [CBPSKUQ5R3MPG237LJL3WPV3H4GGVF3GABUXYA65JJKU6XG7TJSTPO7D](https://lab.stellar.org/r/testnet/contract/CBPSKUQ5R3MPG237LJL3WPV3H4GGVF3GABUXYA65JJKU6XG7TJSTPO7D) | 128981 |
| Rules | [CBO3F2D7B4B6PXYT332JC7LZT7GG77TG3LUI55J2QDMBLXSLSTOSJGM5](https://lab.stellar.org/r/testnet/contract/CBO3F2D7B4B6PXYT332JC7LZT7GG77TG3LUI55J2QDMBLXSLSTOSJGM5) | 32178 |
| Ranking | [CDREK5NKXEZ2KB25OX3DIKKUNQHMYRTJ67YKCCUW5E2HAU5TJWPR5TZI](https://lab.stellar.org/r/testnet/contract/CDREK5NKXEZ2KB25OX3DIKKUNQHMYRTJ67YKCCUW5E2HAU5TJWPR5TZI) | 9380 |
| Settlement | [CAH5OJEBEAMNFRQOAVKTHFRAHMIHMUG7OGFZZJM5M22MVBNGRCPI5K2O](https://lab.stellar.org/r/testnet/contract/CAH5OJEBEAMNFRQOAVKTHFRAHMIHMUG7OGFZZJM5M22MVBNGRCPI5K2O) | 12603 |
| Commerce | [CA5FJNEBTBKUSK567WWWI2FF6GVR753QEB3NRZEA2N2R33AFVB5JTYZQ](https://lab.stellar.org/r/testnet/contract/CA5FJNEBTBKUSK567WWWI2FF6GVR753QEB3NRZEA2N2R33AFVB5JTYZQ) | 10883 |
| TGROW | Tidak ada ID aktif; jangan gunakan ID prediksi manifest | 36979 |

[Transaksi deployment World](https://stellar.expert/explorer/testnet/tx/4a737d201b2e3d7dd7c34e64303def84cf4a20c70fd7781d16ea452dd1255d95). Manifest dan log publik tersedia di artefak `stellar-testnet-core-manifest` pada run deployment. Deployer core disposable tidak dipertahankan. Testnet reset/archival dapat mengubah ketersediaan state; verifikasi ulang RPC sebelum memakai alamat. Tidak ada redeployment otomatis. Gno Onyx V0.1.3 tetap terpisah.
