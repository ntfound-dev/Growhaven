# Growhaven — Character NFT & Cosmetic NFT

Catatan owner 10 Desember 2026. Status: usulan desain, belum diimplementasikan. Usulan jadwal: setelah V0.1.3 agar tidak mengganggu migrasi dan pengujian yang sudah lulus; versi final perlu keputusan owner.

## Character NFT (usulan GH_CHARACTER, GRC721)
- Satu karakter utama per Player ID/wallet; pilih model laki-laki atau perempuan saat registrasi. Model 3D mengikuti preset karakter yang sudah tersedia, bukan gambar avatar statis saja.
- Mint karakter starter gratis dari sisi harga item (gas/deposit jaringan tetap berlaku). Registrasi, pencatatan Player ID, dan mint atomik; klaim ganda ditolak.
- Player ID, username, referral, Coin, profesi, achievement, social verification dan farm tetap terikat profil pemain, bukan aset yang otomatis ikut berpindah.
- Rekomendasi awal: Character NFT utama tidak dapat dijual atau ditransfer (identity-bound). Jika owner ingin avatar tradable, gunakan koleksi skin terpisah atau tetapkan aturan perpindahan karakter sebelum implementasi. Tidak boleh memperdagangkan identitas/referral.
- Migrasi: pemain existing mendapat satu entitlement mint berdasarkan profil terverifikasi, tidak membuat Player ID baru, tidak mereset nama, progres atau referral. Mekanisme anti-replay lintas realm wajib diaudit.

## Cosmetic NFT (usulan GH_COSMETIC, GRC721)
| Slot | Contoh |
|---|---|
| Hair | Gaya rambut |
| Head | Topi petani, topi koki |
| Top | Kaos, kemeja, jaket, apron |
| Bottom | Celana, rok |
| Feet | Sepatu, boots |
| Accessory | Kacamata, tas, perhiasan |
| Outfit | Set lengkap (aturan konflik slot eksplisit) |

Katalog memiliki ID model/asset 3D, metadata NFT, thumbnail, rarity jika diperlukan, compatibility rig, supply policy. Desain laki-laki/perempuan dan unisex; tidak wajib membatasi aksesori berdasarkan gender. Seluruh visual di-render pada avatar 3D, bukan panel pengujian. Default outfit gratis dan selalu tersedia.

## Wardrobe & GROW utility
- Wardrobe di rumah: preview karakter 3D, filter kategori, owned/unowned, equip/unequip dan restore default; mobile/desktop.
- Equip memeriksa owner, slot, compatibility, listing dan nonce. Satu item per slot. NFT equipped harus dilepas sebelum listing/transfer; transfer tidak boleh meninggalkan pointer outfit lama.
- Cosmetic NFT yang disetujui sebagai transferable dapat dijual di Marketplace GROW. Event/achievement cosmetics dapat nontransferable; katalog membedakan keduanya.
- Harga tetap transparan dalam GROW; pembayaran dan mint atomik, batas supply dan mint per wallet bila diperlukan. Tidak menciptakan GROW baru, tidak memaksa pembayaran token untuk core gameplay.
- Kosmetik tidak memberikan bonus produksi, Coin, score, referral atau combat; hindari pay-to-win. Tidak ada random paid loot.
- Entitlement premium lama (garden_theme, farm_banner, festival_decor) tetap dihormati; jangan menganggapnya NFT atau mint pengganti tanpa mapping satu kali yang disetujui.

## Technical gates
Gunakan satu ownership ledger canonical per collection, indeks AVL untuk ID/owner, per-slot bounded state, paginated portfolio dan metadata referensi asset. Hindari menyimpan model 3D lengkap per token. Audit mint, replay, transfer, marketplace atomicity, approvals, wardrobe, slot conflict, ownership, migration and gas/storage. Uji hanya source yang berkaitan; benchmark lama tetap berlaku untuk source yang tidak berubah. Rilis terpisah dari V0.1.3 kecuali owner menyetujui perubahan scope.
