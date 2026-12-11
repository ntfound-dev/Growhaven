# Multiplayer dan kunjungan

Presence opsional menampilkan posisi dan aktivitas visual. Kunjungan estate V015 membutuhkan pemeriksaan izin pemilik, realm dan pengunjung. Snapshot hanya read-only, bukan akses produksi atau stok host.

Scene pengunjung memakai layout dan builder dekorasi luar bersama. Detail interior belum sepenuhnya sama. Snapshot tidak boleh mundur ke block lebih lama. Presence bukan identitas wallet terverifikasi dan bukan bukti tindakan on-chain.

Room dipisah per estate. Hentikan renderer dan bersihkan resource ketika kunjungan ditutup.

Source: [visit scene](../../gno3d/assets/estate-visit-scene.mjs), [layout](../../gno3d/assets/estate-visit-layout.mjs), [presence](../../gno3d/village-presence.mjs). Uji dua pemain nyata masih diperlukan.
