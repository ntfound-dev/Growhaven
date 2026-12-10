# Growhaven V0.1.3 — Gas, Storage dan Skalabilitas

Tanggal: 10 Desember 2026 (WITA). Status: kandidat pengembangan, belum disetujui untuk deployment.
Commit World dan Market: `19b13bfa156f4a5f258e4748dd55e99951c0abe0`.
Commit perbaikan fixture profesi: `985bb1195067834251adbe4cbd206a7a0fc5b5a5`.
Tidak ada perubahan smart contract pada perbaikan fixture.

## 1. Bukti CI

| Bukti | Status | Run |
|---|---|---|
| Core V0.1.3, Leaderboard, Referral | PASS | [48434551135](https://github.com/ntfound-dev/Growhaven/actions/runs/48434551135) |
| Player ID / ordinal satu juta entri | PASS | [48440320153](https://github.com/ntfound-dev/Growhaven/actions/runs/48440320153/job/148790058363) |
| World: 28 receipt transaksi | PASS | [48445648407](https://github.com/ntfound-dev/Growhaven/actions/runs/48445648407/job/148808427207) |
| Market: 4 receipt transaksi | PASS | [48445648407](https://github.com/ntfound-dev/Growhaven/actions/runs/48445648407/job/148808426909) |
| Roles: 18 receipt transaksi | PASS | [48446684831](https://github.com/ntfound-dev/Growhaven/actions/runs/48446684831/job/148812049397) |
| Frontend CI | PASS | [48446684914](https://github.com/ntfound-dev/Growhaven/actions/runs/48446684914) |
| Browser acceptance | CANCELLED, bukan PASS | [48446684927](https://github.com/ntfound-dev/Growhaven/actions/runs/48446684927) |
| Benchmark heap tambahan | CANCELLED; Farm dan Character Profile mengalami runner shutdown | [48440320153](https://github.com/ntfound-dev/Growhaven/actions/runs/48440320153) |

Gas menggunakan Gno v1.8.1-rc.1 pada gnodev loopback. Gas aktual diambil dari receipt dengan HEIGHT positif. Batas 60 juta gas merupakan batas pengujian lokal, bukan batas Onyx. Biaya storage adalah nilai receipt lokal dalam ugnot; 1 GNOT = 1.000.000 ugnot. Tidak ada transaksi publik, wallet produksi, atau deployment Onyx.

## 2. Gas & storage World

Baseline mengukur pemain kedua pada state awal; plus100 mengukur pemain baru setelah 100 akun sintetis unik ditambahkan melalui helper produksi dan dipersistensikan pada chain lokal. Jumlah akhir Farm dan CharacterCount adalah 103. Fixture menyiapkan latar pengujian, memajukan waktu panen, atau menyediakan bahan; aksi yang diukur tetap fungsi produksi. Pemanasan ledger, distribusi alamat dan posisi AVL dapat memengaruhi hasil.

| Transaksi | Gas baseline | Gas +100 | Perubahan | Storage baseline (byte) | Storage +100 (byte) | Deposit +100 (ugnot) |
|---|---:|---:|---:|---:|---:|---:|
| CreateCharacterWithReferral | 21,467,155 | 40,574,576 | 89.01% | 12,381 | 12,562 | 1,256,200 |
| Claim | 26,646,810 | 37,525,638 | 40.83% | 106,330 | 106,886 | 10,688,600 |
| Plant | 20,621,076 | 21,926,435 | 6.33% | 43 | 134 | 13,400 |
| Water | 19,873,647 | 21,180,800 | 6.58% | 6 | 7 | 700 |
| Harvest | 29,107,157 | 28,341,964 | -2.63% | 1,815 | 1,755 | 175,500 |
| SellWheat | 23,958,138 | 32,002,709 | 33.58% | 1,638 | 1,659 | 165,900 |
| SelectProfession | 18,784,517 | 20,090,503 | 6.95% | 30 | 30 | 3,000 |
| ClaimProfessionStarter | 30,049,657 | 33,259,442 | 10.68% | 26,953 | 26,006 | 2,600,600 |
| PlantLandCrop | 25,538,735 | 27,959,139 | 9.48% | 56 | 90 | 9,000 |
| FertilizeWheat | 19,936,370 | 21,243,483 | 6.56% | 6 | 7 | 700 |
| CreateOrder | 22,179,361 | 23,841,401 | 7.49% | 4,226 | 3,258 | 325,800 |
| CancelOrder | 20,170,852 | 21,693,253 | 7.55% | 41 | 47 | 4,700 |
| CreateBarter | 21,405,361 | 22,956,119 | 7.24% | 2,704 | 3,683 | 368,300 |
| CancelBarter | 20,791,457 | 22,313,598 | 7.32% | 35 | 54 | 5,400 |

## 3. Rancher, Chef, Craftsman

| Profesi | Transaksi | Gas used | Storage receipt (byte) | Delta realm (byte) | Deposit receipt (ugnot) |
|---|---|---:|---:|---:|---:|
| Rancher | CreateCharacter | 19,551,145 | 6,405 | 6,405 | 640,500 |
| Rancher | Claim | 25,241,529 | 104,285 | 104,285 | 10,428,500 |
| Rancher | SelectProfession | 18,567,039 | 31 | 31 | 3,100 |
| Rancher | ClaimProfessionStarter | 34,115,862 | 39,512 | 39,512 | 3,951,200 |
| Rancher | FillLivestockWater | 19,469,117 | 6 | 6 | 600 |
| Rancher | WaterLivestock | 21,394,425 | 36 | 36 | 3,600 |
| Rancher | FeedLivestock | 24,836,987 | — | 0 | — |
| Chef | CreateCharacter | 20,500,332 | 10,340 | 10,340 | 1,034,000 |
| Chef | Claim | 26,638,076 | 106,324 | 106,324 | 10,632,400 |
| Chef | SelectProfession | 18,784,136 | 28 | 28 | 2,800 |
| Chef | ClaimProfessionStarter | 30,532,481 | 25,809 | 25,809 | 2,580,900 |
| Chef | SetCafeOpen | 20,750,272 | 6 | 6 | 600 |
| Chef | StartRecipe | 25,648,653 | 101 | 101 | 10,100 |
| Craftsman | CreateCharacter | 22,481,155 | 10,357 | 10,357 | 1,035,700 |
| Craftsman | Claim | 27,955,787 | 106,300 | 106,300 | 10,630,000 |
| Craftsman | SelectProfession | 19,004,625 | 33 | 33 | 3,300 |
| Craftsman | ClaimProfessionStarter | 35,185,019 | 25,743 | 25,743 | 2,574,300 |
| Craftsman | StartCraft | 26,150,585 | 95 | 95 | 9,500 |

FeedLivestock tidak mengeluarkan field storage delta pada receipt; qstorage menunjukkan perubahan realm target 0 byte. Tanda — berarti tidak tersedia, bukan nol. Urutan Rancher: FillLivestockWater → WaterLivestock → FeedLivestock. Pengujian sebelumnya gagal karena tempat air kosong, bukan out of gas.

## 4. Market GROW

| Fase | Transaksi | Gas used | Storage receipt (byte) | Delta realm (byte) | Deposit receipt (ugnot) |
|---|---|---:|---:|---:|---:|
| market | InitializeMarket | 3,046,547 | 75 | 75 | 7,500 |
| market | ListCommodity | 16,688,939 | 3,227 | 3,227 | 322,700 |
| market | Approve | 6,237,846 | 1,095 | 1,095 | 109,500 |
| market | BuyCommodity | 32,258,665 | 6,850 | 5,853 | 685,000 |

Delta storage realm target tidak selalu sama dengan delta seluruh transaksi lintas realm, seperti BuyCommodity. Pengujian memeriksa penyelesaian listing, saldo GROW dan barang pembeli. NFT starter diuji melalui ClaimProfessionStarter, tetapi seluruh lifecycle NFT dan marketplace belum diuji dalam run ini.

## 5. Skalabilitas indeks yang benar-benar diuji

Durasi wall clock termasuk proses test CLI, bukan waktu transaksi blockchain. Ukuran 500.000 tidak diuji terpisah. Lulus pada satu juta entri tidak berarti satu juta pemain aktif simultan.

| Jumlah entri | Leaderboard | Referral | Gas/storage transaksi pada populasi tersebut |
|---:|---|---|---|
| 1.000 | PASS, 2.47 s | PASS, 4.49 s | Belum diuji |
| 10.000 | PASS, 10.62 s | PASS, 18.43 s | Belum diuji |
| 100.000 | PASS, 76.90 s | PASS, 90.10 s | Belum diuji |
| 500.000 | Belum diuji terpisah | Belum diuji terpisah | Belum diuji |
| 1.000.000 | PASS, 627.13 s | PASS, 1723.61 s | Belum diuji |

Player ID: satu juta entri PASS, 708.51 s. Benchmark indeks tidak mengukur TPS, kapasitas block, fee jaringan, gas transaksi, atau ukuran database node. Hasil lulus dipertahankan; jangan ulang kecuali perubahan source terkait.

## 6. Proyeksi 1k / 10k / 100k / 500k / 1M pemain

**PROYEKSI LINEAR, BUKAN HASIL UJI.** Dasar skenario: receipt plus100 untuk Claim sebesar 106.886 byte. Tiga transaksi onboarding Farmer (CreateCharacterWithReferral, Claim, ClaimProfessionStarter) berjumlah 145.454 byte dan 111.359.656 gas. Angka mengasumsikan setiap pemain mengulang tiga aksi dengan biaya identik; bukan simulasi lengkap perjalanan onboarding (tidak mencakup tutorial, SelectProfession dan aksi lain), bukan estimasi gas per transaksi pada populasi besar, bukan TPS. GB menggunakan 1.000.000.000 byte.

| Pemain | Claim saja (byte) | Claim saja (GB) | Tiga aksi (GB) | Total gas tiga aksi pada biaya tetap |
|---:|---:|---:|---:|---:|
| 1,000 | 106,886,000 | 0.107 | 0.145 | 111,359,656,000 |
| 10,000 | 1,068,860,000 | 1.069 | 1.455 | 1,113,596,560,000 |
| 100,000 | 10,688,600,000 | 10.689 | 14.545 | 11,135,965,600,000 |
| 500,000 | 53,443,000,000 | 53.443 | 72.727 | 55,679,828,000,000 |
| 1,000,000 | 106,886,000,000 | 106.886 | 145.454 | 111,359,656,000,000 |

Storage ini bukan ukuran disk validator atau total state blockchain: belum termasuk overhead DB, source/genesis tetap, sejarah transaksi, indeks lain, transaksi lanjutan, profesi berbeda, dan variasi serialisasi. Pertumbuhan gas terhadap populasi tidak diketahui; jangan memperkirakan gas per transaksi satu juta pemain melalui ekstrapolasi linear dari dua titik. Pada tarif deposit receipt lokal 100 ugnot/byte, Claim contoh memerlukan 10.6886 GNOT deposit, tetapi ini bukan quote fee/deposit Onyx dan tidak mencakup gas fee.

## 7. Temuan dan batas rilis

- Gas tertinggi di 50 receipt berhasil adalah CreateCharacterWithReferral plus100 (40.574.576). Semua receipt yang diukur berada di bawah batas lokal 60.000.000.
- Registrasi referral naik sekitar 89%, Claim sekitar 41% pada dua cohort lokal. Tidak menyimpulkan tren pertumbuhan dari dua cohort.
- Claim Farm menghasilkan sekitar 104 KiB tambahan state dalam contoh plus100. Profiling dan optimasi storage dapat dipertimbangkan pada rilis berikutnya, tidak diterapkan pada rilis ini.
- Belum terbukti gas pada 1k/10k/100k/500k/1M pemain persisten, TPS, beban validator, deposit Onyx, atau kesiapan produksi.
- Keputusan saat ini: dokumentasikan hasil; jangan mengubah SC, jangan mengulang CI yang sudah PASS, jangan deploy.
- Browser acceptance terhenti; status ini tidak boleh disamakan dengan keberhasilan.
- Sumber receipt lengkap tersedia dalam log dan artifact JSONL pada run di bagian 1. Detail metodologi: [v013-gas-storage.md](v013-gas-storage.md) dan [v013-scale-benchmarks.md](v013-scale-benchmarks.md).
