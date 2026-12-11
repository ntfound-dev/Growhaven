# Marketplace dan keamanan

World dan Market mempunyai scope realm masing-masing. Jangan menggunakan quote V013 untuk transaksi V015. Baca ulang actor, harga, kepemilikan, nonce dan allowance yang relevan. Settlement serta perubahan saldo mengikuti receipt dan state kontrak.

| Risiko | Kontrol |
| --- | --- |
| Akun/realm salah | Validasi scope |
| Transaksi duplikat | Pending journal dan receipt |
| Delegasi berlebihan | Allowlist, batas waktu, anggaran dan revoke |
| Quote usang | Preflight terbaru |
| Aset pihak lain | Validasi kepemilikan dan izin |
| Aktivasi palsu | Proof source dan manifest |

Konversi Coin/GROW memerlukan quote dan pool yang tersedia. UI tidak membuktikan pendanaan. Jangan menyimpan kredensial atau dokumen founder privat. Tidak ada klaim audit keamanan independen.

Source: [market adapter](../../gno3d/chain/market-v01-adapter.mjs), [NFT contract adapter](../../gno3d/chain/nft-contract.mjs). [Audit V013](legacy/v013-market-audit.md), [security](legacy/v013-security-audit.md).
