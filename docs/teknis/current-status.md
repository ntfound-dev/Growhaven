# Status release

Pemeriksaan 11 Desember 2026 (WITA), source gameplay [c4ba9bf](https://github.com/ntfound-dev/Growhaven/commit/c4ba9bf64a6517ccc15800245951a158bb05f9fa).

| Komponen | Status |
| --- | --- |
| Rute default source | V0.1.3 |
| World dan Market V0.1.5 | Kandidat; proof aktivasi belum tersedia di frontend |
| Fasilitas luar Chef/Craftsman | Terimplementasi |
| Auto-sign V015 | Kandidat, memerlukan proof kebijakan sesi |
| Kunjungan V015 | Read-only; uji dua akun nyata belum diverifikasi |
| Vercel | SHA production belum diperiksa |

CI pada commit gameplay tersebut:

| Workflow | Hasil |
| --- | --- |
| [Frontend #345](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417835) | Success |
| [Browser #616](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417825) | Success |
| [V013 route #135](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417814) | Success |

Belum terverifikasi: aktivasi publik V015, actor dan inisialisasi market, transaksi Adena fisik, kunjungan dua akun, FPS/memori HP serta SHA production. CI tidak menggantikan bukti tersebut.

Source: [release-route.mjs](../../gno3d/chain/release-route.mjs). Riwayat: [status lama](legacy/current-status.md).
