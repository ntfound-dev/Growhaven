# Growhaven client — catatan integrasi 14 Desember 2026

Historical checkpoint, not current production certification.

Batch terakhir berada di main lokal di atas origin/main 634fd39. Integrasi sebelumnya memakai 8b82a2c. Perubahan dekorasi sebelumnya sudah ada di baseline. Beta aktif memakai V013. V015 tetap inert. Tooling trailer tidak tersedia di checkout ini.

## Pengujian Public Village dan komponen

Pengujian memakai Playwright Chromium dan SwiftShader lokal, Traveler V013 tanpa wallet. Playwright menyajikan dist dari disk, memblokir koneksi eksternal dan menahan W. Kondisi siang cerah, enam frame pemanasan, 22 frame sampel, satu pengukuran per ukuran. Tabel membandingkan mode Auto sebelum dan setelah adaptasi frame lambat pada basis 93a60c6. Pengukuran draw menghitung panggilan WebGL termasuk pass bayangan. Heap JS dalam MB tidak mencakup VRAM.

| Viewport | FPS awal / akhir | Draw per frame awal / akhir | Heap awal / akhir |
| --- | --- | --- | --- |
| 640 × 520 | 2,88 / 3,95 | 2022 / 863 | 21,7 / 33,1 |
| 390 × 844 | 3,08 / 4,71 | 1376 / 217 | 23,1 / 26,0 |
| 1280 × 720 | 1,68 / 2,38 | 2119 / 960 | 21,7 / 23,1 |

Setelah lima frame berturut-turut di atas 100 ms, Auto membatasi rasio piksel ke 0,80 dan mematikan bayangan dinamis. Kualitas kembali setelah 180 frame di bawah 18 ms. Pilihan manual tetap berlaku. Perlu pengujian lebih lama untuk menilai heap dan uji perangkat fisik untuk target FPS.

Tes rig mencakup kedua avatar untuk tabur bibit dan pupuk. Preview komponen mencakup kontak paruh dengan air dan pakan, sarang ayam, terbang lebah, gerak sapi, talenan dan serpihan gergaji. Pengujian Web Audio dengan AudioContext Chromium mengukur keluaran saat berpindah suasana dan kembali nol setelah putus koneksi. Seluruh suara baru disintesis oleh kode proyek tanpa sampel pihak ketiga.

## Pemeriksaan sebelumnya

- Build, oxlint app, git diff --check dan 622 tes frontend lulus. Tidak ada transaksi atau deployment.
- Chromium WebGL menjalankan rig dan alat asli secara terpisah untuk kedua gender. Selama 36 frame penyiram, tangan pendukung tetap pada pegangan. Pada 26 frame per avatar untuk pembukaan kotak lebah, jarak maksimum tangan kiri ke pegangan selama kontak sekitar 0,0073 unit. Pemeriksaan ini tidak mengukur FPS gameplay.
- Air memantul sekali memakai partikel yang sama dan suara sintetis saat menyentuh permukaan. Isi keranjang hanya membaca stok aktual. Partikel panen mengikuti telapak lalu melewati sisi bahu menuju keranjang. Tes gerak memeriksa titik kontak pada simulasi 30, 60 dan 120 Hz.
- Rancher memakai titik genggam tutup dan wadah pakan. Telur berpindah satu per satu. Tes memeriksa pemulihan tutup dan posisi telur saat dibatalkan.

## Peta dan perubahan

- pages/game mengoordinasikan Farm, Ranch, rute workpath, partikel, dan kamera. pages/village mengoordinasikan plaza, cafe dan workshop. Keduanya memakai rig farm-avatar-rig yang juga dirender character-stage. Head pivot menggerakkan wajah, rambut, topi dan kacamata. Tangan dan siku membulat, langkah memakai jarak aktual. Pita bunga mengikuti gaya perempuan secara otomatis.
- work-contact memecahkan jangkauan dua ruas dalam ruang tubuh. Target jauh dibatasi panjang lengan. Rute, jadwal gameplay, collision dan hasil tetap mengikuti controller lama. Partikel panen melewati tangan, air mengikuti lintasan parabola, telur memakai mesh sarang, dan ember memanfaatkan target cowWorkTarget. Cek lagi posisi ekstrem dan interupsi saat konfirmasi tertunda.
- cafe-scene menyediakan permukaan sup untuk sasaran sendok. Prop workshop mengikuti pergelangan. ranch-actors melengkapi sambungan kaki dan gerak telinga, ranch-hens menambah kepakan. Pedagang tertentu di farm-shop-scene menyapa dari tempat. Interpolasi tamu memakai delta waktu. Data tampilan terbatas oleh protokol lama.
- ui/player-settings memiliki AudioContext dan musik yang sudah ada. ui/scene-audio membangkitkan suara dari osilator dan noise lokal, dengan 7 kanal efek dan 3 kanal ambien. Sumber suara baru adalah sintesis asli dalam kode, mengikuti LICENSE repository. Tidak ada rekaman atau sampel pihak ketiga. Pengaturan volume dan mute memakai growhaven-mix-v1. Sound effects mengikuti sakelar lama.
- world/scene-meshes menyimpan material dan geometri, estate-static-batches menggabungkan semak dan dekorasi plaza. sky-clock menambah gradasi fajar dan sore. sky-panorama, night-lighting, vegetation, estate-decor, rooms, layout dan ui/graphics tetap menangani atmosfer, lampu, lanskap, bangunan serta kualitas adaptif.

## Verifikasi awal 13 Desember

Build dan lint lulus. Sebanyak 597 tes frontend lulus pada salinan LF (file client dan tes terbaru). Di Windows, check-frontend menolak backslash pada app/assets/apiary.svg. Lima tes katalog pada checkout CRLF gagal karena regex membaca CR. Tidak ada perubahan pada builder atau kontrak. Tiga tes baru mencakup kedua gender, target di luar jangkauan dan fase langkah 30/60/120 Hz.

Playwright Chromium headless WebGL, kualitas low, Public Village V013 malam cerah, 640 x 520, sesi Traveler, keyboard W, sampel 18 frame setelah pemanasan. File build dipenuhi oleh Playwright dari disk lokal karena server Windows menolak separator. Koneksi eksternal diblokir sehingga ada ERR_FAILED di console. Tidak ada pengiriman transaksi. Sebelum memakai modul app dari 2591b8e dan sesudah memakai build perubahan plaza.

| Metrik | Sebelum | Sesudah |
| --- | ---: | ---: |
| FPS | 4,62 | 4,74 |
| Panggilan draw WebGL per frame | 1005 | 862 |
| Heap JS sesaat (MB desimal) | 24,14 | 21,50 |

Sampel singkat di mesin kerja dengan beban lain. Belum membuktikan peningkatan FPS, ketiadaan kebocoran atau target perangkat. Dua sumber buffer audio terpicu, kualitas dengar belum diperiksa. Estate Chef dan Craftsman dibuka sebagai tamu. Uji Local Farm 1024 x 640 dan 390 x 844 memakai jalur lama dan dikecualikan dari hasil beta.

## Pekerjaan terbuka

Profil V013 diperlukan untuk pengujian end-to-end Farm dan Ranch. Verifikasi ulang gerak semua pekerjaan, interior, pembatalan, interupsi, hujan, multiplayer dan Android fisik. Belum ada validasi visual tiap genggaman, kaki, penyerahan barang, konsumsi bahan, dan kesesuaian aksesori lintas area. Penanganan panen masih berupa partikel. Belum ada semua gestur sosial, pilihan topi terpisah, seluruh efek lingkungan, audio per mesin, dan rangkaian penyajian atau perakitan lengkap. Periksa ulang aksi di profil pemilik setelah perubahan panel produksi Rancher.

## Berkas client dan tes

- M app/market/farm-shop-scene.mjs
- M app/pages/game.mjs
- M app/pages/village.mjs
- M app/player/character-stage.mjs
- M app/player/cosmetic-rig-v015.mjs
- M app/player/farm-avatar-rig.mjs
- M app/player/farm-walk-motion.mjs
- M app/player/farm-work-props.mjs
- A app/player/work-contact.mjs
- M app/professions/chef/cafe-scene.mjs
- M app/professions/rancher/ranch-actors.mjs
- M app/professions/rancher/ranch-apiary.mjs
- A app/professions/rancher/ranch-grips.mjs
- M app/professions/rancher/ranch-hens.mjs
- M app/professions/rancher/ranch-props.mjs
- M app/professions/rancher/ranch-scene.mjs
- M app/ui/player-settings.mjs
- A app/ui/scene-audio.mjs
- M app/world/estate-presence-peers.mjs
- M app/world/estate-static-batches.mjs
- M app/world/scene-meshes.mjs
- M app/world/sky-clock.mjs
- M app/world/vegetation.mjs
- A tools/tests/frontend/player/work-contact.test.mjs
- A tools/tests/frontend/professions/rancher/ranch-grips.test.mjs

## Perubahan di atas 634fd39

Build, lint aplikasi, git diff --check dan 655 tes frontend lulus setelah integrasi.

- app/pages/game.mjs
- app/pages/village.mjs
- app/player/work-contact.mjs
- app/professions/chef/cafe-scene.mjs
- app/professions/craftsman/workshop-scene.mjs
- app/professions/rancher/ranch-actors.mjs
- app/professions/rancher/ranch-apiary.mjs
- app/professions/rancher/ranch-contact.mjs
- app/professions/rancher/ranch-hens.mjs
- app/ui/controls.mjs
- app/ui/graphics.mjs
- app/ui/scene-audio.mjs
- docs/teknis/client-polish.md
- tools/tests/frontend/growhaven-controls.test.mjs
- tools/tests/frontend/player/work-contact.test.mjs
- tools/tests/frontend/professions/rancher/growhaven-ranch.test.mjs
