# Profesi dan fasilitas

| Profesi | Hasil | Kebutuhan |
| --- | --- | --- |
| Farmer | Tanaman, pangan, serat | Bibit, alat, pupuk |
| Rancher | Susu, telur, madu, lilin, pupuk | Pakan, air, perawatan |
| Chef | Makanan dan minuman | Hasil Farmer/Rancher, alat |
| Craftsman | Bahan olahan, alat dan infrastruktur | Kayu, serat, mineral, kulit |

Aturan satu profesi permanen dan klaim starter sekali berlaku pada kandidat V015. Periksa [status](teknis/current-status.md).

Farmer bekerja di Starter Farm. Satu lahan NFT untuk satu petak merupakan aturan yang harus dibedakan dari slot native versi terdahulu. Rancher memiliki kandang sapi, ayam dan apiary dengan perawatan tersendiri.

## Chef — Culinary Estate

| Lokasi | Aktivitas |
| --- | --- |
| Kitchen | Resep makanan dan pengambilan hasil |
| Café | Makan, minum, layanan pelanggan |
| Drinks Pavilion | Resep minuman |
| Water Well | GatherKitchenWater |
| Outdoor Pantry | Inventaris bersama |
| Garden Dining | Duduk/berdiri |
| Home | Pemulihan |

## Craftsman — Workshop Estate

| Lokasi | Aktivitas |
| --- | --- |
| Timber Yard | GatherWood |
| Outdoor Sawmill | Produksi plank |
| Iron Forge | Produksi ironIngot |
| Workshop | Alat, perakitan, furnitur |
| Material Warehouse | Inventaris bersama |
| Craft Pickup | Ambil hasil |
| Home | Pemulihan |

Fasilitas luar mengikuti penempatan yang lolos collider. Biaya, durasi, kapasitas, bahan dan hasil berasal dari kontrak; bangunan bukan saldo atau NFT tambahan. Uji transaksi fisik masih diperlukan.

Source: [layout](../gno3d/profession-estates.mjs), [fixture](../gno3d/estate-landscape.mjs), [katalog](../gno3d/chain/production-v012-catalog.mjs).
