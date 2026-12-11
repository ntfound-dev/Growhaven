# Arsitektur dan smart contract

| Direktori | Tanggung jawab |
| --- | --- |
| [gno3d](../../gno3d/) | Three.js, UI, scene, kontrol |
| [gno3d/chain](../../gno3d/chain/) | RPC, wallet, parsing, allowlist, receipt |
| [contracts](../../contracts/) | Source World dan penambahan release |
| [release-tools](../../release-tools/) | Simulasi, deployment dan proof publik |
| [server](../../server/) dan [api](../../api/) | Presence |
| [tests](../../tests/) | Regresi |

Alur Onyx: perintah UI, validasi adapter, persetujuan wallet, receipt, lalu pembacaan state. Mode lokal terpisah dari saldo testnet.

Source dasar: contracts/world, tambahan contracts/v013 dan contracts/v014. [prepare-v015-release.py](../../script/prepare-v015-release.py) membentuk paket V015; tidak menimpa realm immutable.

Jaringan onyx-1, prefix gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/. Rute default growhaven_v0_1_3. Kandidat growhaven_v0_1_5 dan growhaven_market_v0_1_5.

V015 menerapkan pemilihan profesi permanen dan starter sekali; bisnis sekunder ditolak. Produksi, kapasitas, cooldown, kepemilikan dan settlement harus diperiksa kontrak. Posisi avatar bukan bukti on-chain. Namespace bukan bukti aktivasi.

[Audit kontrak historis](legacy/canonical-world-audit.md) · [V015](legacy/v015-single-profession.md)
