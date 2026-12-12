# Growhaven client — catatan integrasi 13 Desember 2026

Branch feature/game-client-polish dibuat dalam worktree terpisah. Checkout main lama c83f217 bersih dan tertinggal 523 commit pada fetch pertama (c847da7). Implementasi dimulai pada 2591b8e dan diintegrasikan dengan 75070cf6504b1b2d647b8bb73083f93d4bfb7023. Pembaruan terakhir tidak mengubah app. Beta aktif memakai V013. V015 tetap inert. Tidak ada tooling trailer di worktree.

## Peta dan perubahan

- pages/game mengoordinasikan Farm, Ranch, rute workpath, partikel, dan kamera. pages/village mengoordinasikan plaza, cafe dan workshop. Keduanya memakai rig farm-avatar-rig yang juga dirender character-stage. Head pivot menggerakkan wajah, rambut, topi dan kacamata. Tangan dan siku membulat, langkah memakai jarak aktual. Pita bunga mengikuti gaya perempuan secara otomatis.
- work-contact memecahkan jangkauan dua ruas dalam ruang tubuh. Target jauh dibatasi panjang lengan. Rute, jadwal gameplay, collision dan hasil tetap mengikuti controller lama. Partikel panen melewati tangan, air mengikuti lintasan parabola, telur memakai mesh sarang, dan ember memanfaatkan target cowWorkTarget. Cek lagi posisi ekstrem dan interupsi saat konfirmasi tertunda.
- cafe-scene menyediakan permukaan sup untuk sasaran sendok. Prop workshop mengikuti pergelangan. ranch-actors melengkapi sambungan kaki dan gerak telinga, ranch-hens menambah kepakan. Pedagang tertentu di farm-shop-scene menyapa dari tempat. Interpolasi tamu memakai delta waktu. Data tampilan terbatas oleh protokol lama.
- ui/player-settings memiliki AudioContext dan musik yang sudah ada. ui/scene-audio membangkitkan suara dari osilator dan noise lokal, dengan 7 kanal efek dan 3 kanal ambien. Sumber suara baru adalah sintesis asli dalam kode, mengikuti LICENSE repository. Tidak ada rekaman atau sampel pihak ketiga. Pengaturan volume dan mute memakai growhaven-mix-v1. Sound effects mengikuti sakelar lama.
- world/scene-meshes menyimpan material dan geometri, estate-static-batches menggabungkan semak dan dekorasi plaza. sky-clock menambah gradasi fajar dan sore. sky-panorama, night-lighting, vegetation, estate-decor, rooms, layout dan ui/graphics tetap menangani atmosfer, lampu, lanskap, bangunan serta kualitas adaptif.

## Verifikasi lokal

Build dan lint lulus. Sebanyak 597 tes frontend lulus pada salinan LF (file client dan tes terbaru). Di Windows, check-frontend menolak backslash pada app/assets/apiary.svg. Lima tes katalog pada checkout CRLF gagal karena regex membaca CR. Tidak ada perubahan pada builder atau kontrak. Tiga tes baru mencakup kedua gender, target di luar jangkauan dan fase langkah 30/60/120 Hz.

Playwright Chromium headless WebGL, kualitas low, Public Village V013 malam cerah, 640 x 520, sesi Traveler, keyboard W, sampel 18 frame setelah pemanasan. File build dipenuhi oleh Playwright dari disk lokal karena server Windows menolak separator. Koneksi eksternal diblokir sehingga ada ERR_FAILED di console. Tidak ada pengiriman transaksi. Sebelum memakai modul app dari 2591b8e dan sesudah memakai build perubahan plaza.

| Metrik | Sebelum | Sesudah |
| --- | ---: | ---: |
| FPS | 4,62 | 4,74 |
| Panggilan draw WebGL per frame | 1005 | 862 |
| Heap JS sesaat (MB desimal) | 24,14 | 21,50 |

Sampel singkat di mesin kerja dengan beban lain. Belum membuktikan peningkatan FPS, ketiadaan kebocoran atau target perangkat. Dua sumber buffer audio terpicu, kualitas dengar belum diperiksa. Estate Chef dan Craftsman dibuka sebagai tamu. Uji Local Farm 1024 x 640 dan 390 x 844 memakai jalur lama dan dikecualikan dari hasil beta.

## Pekerjaan terbuka

Profil V013 diperlukan untuk pengujian end-to-end Farm dan Ranch. Verifikasi ulang gerak semua pekerjaan, interior, pembatalan, interupsi, hujan, multiplayer dan Android fisik. Belum ada validasi visual tiap genggaman, kaki, penyerahan barang, konsumsi bahan, dan kesesuaian aksesori lintas area. Penanganan panen masih berupa partikel. Belum ada semua gestur sosial, pilihan topi terpisah, seluruh efek lingkungan, audio per mesin, dan rangkaian penyajian atau perakitan lengkap. Tidak ada persetujuan push atau deployment.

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
