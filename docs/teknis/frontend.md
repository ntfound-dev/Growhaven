# Frontend

Entry point: gno3d/index.html, play.html dan village.html. Rute dan realm dipilih release-route.mjs.

| Modul | Fungsi |
| --- | --- |
| world-play.mjs | Farmer dan Rancher |
| village.mjs | Desa, Chef dan Craftsman |
| profession-estates.mjs | Layout dan portal |
| estate-landscape.mjs | Fixture dan titik kerja |
| estate-decor.mjs | Model dan collider |
| assets/estate-production-ui.mjs | Panel produksi |
| assets/estate-static-batches.mjs | Batching dekorasi |

Fasilitas luar berasal dari fixture yang lolos penempatan. Titik kerja dijaga dari vegetasi dan dipakai minimap. Jika titik produksi luar tidak tersedia, resep kembali ke fasilitas yang sesuai. Inventaris tetap satu sumber; animasi tidak menghasilkan barang.

Batching hanya pada mesh statis kompatibel. Avatar, animasi, signage dan objek interaktif tidak digabung. Ukur performa pada HP; draw call berkurang tidak menjamin FPS tertentu.

Ikuti [DESIGN.md](../../DESIGN.md). Jangan membuat panel dashboard, controller transaksi atau katalog resep duplikat.
