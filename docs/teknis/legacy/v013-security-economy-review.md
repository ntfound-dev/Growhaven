# Growhaven V0.1.3 — Security & Economy Review
Tanggal: 10 Desember 2026 WITA. Baseline commit: `7ac53d1acf9799af4143a93905ad3e08571b425f`.
Status: review source terarah, bukan audit independen atau persetujuan deploy. Sesuai arahan owner, tidak mengubah SC atau mengulang benchmark yang sudah lulus. Semua release gate tetap berlaku.

## 1. Hasil review dan bukti

| Area | Status review | Bukti source / batas |
|---|---|---|
| Coin escrow | Kontrol ditemukan; pengujian lifecycle V0.1.3 belum lengkap | world/market.gno: createOrder, deliverOrder, refund; saldo terkunci, reservasi barang, status, expiry, pemeriksaan limit. Create/cancel diuji signed; deliver/refund expiry dan semua jalur mint/burn belum dibuktikan ulang untuk kandidat. |
| GROW supply | Kontrol ditemukan | grow/token.gno: maximumSupply 100 juta * 10^6; initialize melakukan mint ke vault; scope review ini bukan audit seluruh distribusi, controller, presale atau state live. |
| GROW market & custody | Kontrol ditemukan; signed commodity PASS | settlement/market.gno: wallet, BuyCommodity, exact allowance dan quote. settlement/orders.gno: requireCustody, closeGrowOrder, refundGrowOrder. settlement/conversion.gno: quota, expectedUsed, expectedPeriod, pool accounting. Signed V0.1.3 belum mencakup semua NFT/order/refund/conversion. |
| Referral | Registrasi aktif, reward diblokir | v013/referral.gno, referral-rewards.gno, identity-review.gno: immutable parent, ID lebih kecil, flag false dan authority kosong. Tidak ada payout Coin/GROW pada reward candidate. |
| NFT | Kontrol source ditemukan | v013/fence.gno, equipment.gno, generator patch_land_equipment/patch_fence/patch_referral_rewards: ledger ownership, installed/equipped lock, listing nonce, bounded portfolio. Core tests dan starter mint PASS; signed fence transfer/install/removal dan tool lifecycle belum dibuktikan lengkap. |
| Leaderboard | Indeks PASS; aturan ekonomi belum final | v013/ranking.gno dan generator patch_ranking. Lihat temuan di bawah. |
| Auto-sign | Belum diaudit pada checkpoint ini | Otorisasi, allowlist aksi, gas/fee/session expiry, replay, logout dan mobile/desktop wallet acceptance masih perlu verifikasi. Jangan anggap aman dari hasil gas saja. |

Referensi: semua path source di atas relatif terhadap contracts/ kecuali generator `script/prepare-v013-release.py`. Kandidat dihasilkan melalui generator; jangan menganggap source legacy langsung sama dengan staged candidate.

## 2. Temuan source yang perlu keputusan

| ID | Prioritas | Temuan | Tindakan sebelum penggunaan terkait |
|---|---|---|---|
| E01 | Tinggi — kebijakan ekonomi | Weekly Earnings adalah cash flow provisional, bukan profit. `patch_ranking` mencatat pembelian NPC dan Coin order sebagai operating expenses, termasuk item personal bila tidak dibedakan. `dineAtCafe` juga tercakup pada hook pembelian cafe. | Definisikan klasifikasi biaya personal, operasional, modal, transfer, harga pokok; label UI sebagai operating cash sampai kebijakan final. |
| E02 | Sedang — akurasi | `renewQueen` di world/v01-apiary.gno memakai pay(f,8) dan mencatat cashFlows[2].maintenance; hook pay hanya syncWealthRank, tidak recordOperatingCash. Hook maintenance yang ada khusus secondaryBatchFee. Biaya renew queen tidak tercatat pada Weekly Earnings. | Putuskan klasifikasi maintenance dan tambahkan hook serta targeted assertion pada update berikut. |
| E03 | Tinggi — integritas ranking bila diberi hadiah | `deliverOrder` menerima reward 1..100000 dengan validasi stok dan saldo tetapi tanpa batas harga pasar atau bukti operator independen. `recordOperatingCash` mengkredit seller pada settlement. Aktivitas trade asli tidak membuktikan perdagangan independen. | Jangan gunakan Weekly Earnings/Community untuk payout; kebijakan anti-wash, harga/volume, review dan koreksi ranking diperlukan. |
| E04 | Sedang — konsistensi UI/achievement | Leaderboard legacy memakai perbandingan skor strictly greater saat insert; board baru tie-break alamat ascending (`rankLessV013`). `FinalizeLeaderboard` memanggil finalize legacy dan baru. Pada skor sama, pemenang legacy dan baru bisa berbeda. | Satu tie policy resmi, test kasus tie dan rollover dua ABI, definisikan sumber winner yang digunakan UI. |
| E05 | Tinggi — keamanan referral | Dua peer wallet dan satu completion bukan bukti dua manusia atau provenance barang. Social provider/wallet proof belum terhubung. | Pertahankan referralQualificationEnabled, referralRewardEnabled, referralReviewEnabled = false. Jangan aktifkan hadiah sebelum policy dan backend siap. |
| E06 | Release blocker | Realm V0.1.3 fresh state; generator tidak berisi migrasi. Starter land berubah dari 6 ke 1 plot. Legacy GRC721 identity, stock/plot aktif, escrow dan GROW allowance tidak ikut pindah otomatis. | Audit migrasi terpisah: source live, snapshot, in-flight obligations, reconciliation, ownership, rollback/claim dan persetujuan user. |

E01/E02/E04 merupakan inkonsistensi kebijakan/hook yang teridentifikasi dari source; belum diuji sebagai regresi signed. E03/E05 merupakan risiko ekonomi yang belum ditutup, bukan bukti pencurian atau exploit yang sudah terjadi. Tidak ada klaim bebas kerentanan.

## 3. Bukti CI dipertahankan

- [Core dan index suite](https://github.com/ntfound-dev/Growhaven/actions/runs/48434551135): PASS, termasuk Leaderboard/Referral 1k, 10k, 100k, 1M.
- [World/Market signed gas](https://github.com/ntfound-dev/Growhaven/actions/runs/48445648407): job World dan Market PASS; Roles awal gagal karena trough belum diisi.
- [Roles repair](https://github.com/ntfound-dev/Growhaven/actions/runs/48446684831): PASS, tidak mengulang World/Market.
- [Frontend CI](https://github.com/ntfound-dev/Growhaven/actions/runs/48446684914): PASS.
- [Browser acceptance](https://github.com/ntfound-dev/Growhaven/actions/runs/48446684927): CANCELLED.
- [Gas/storage/capacity report](v013-gas-storage-capacity-report.md): 50 receipt, baseline dan +100 background players; proyeksi bukan pengujian populasi besar.

## 4. Checklist berikutnya (tanpa rerun benchmark indeks)

1. Audit migrasi V0.1.2: inventaris, Coin/escrow, NFT IDs/owner, progress, role, starter entitlement, crop/job, GROW conversion pool dan market liabilities. Identifikasi source realm yang benar sebelum snapshot.
2. Verifikasi kompatibilitas GROW dan market authorization pada kandidat yang tepat. GROW existing dependency tidak perlu mint ulang.
3. Putuskan policy temuan E01–E05; jika perubahan disetujui, gunakan targeted tests untuk jalur yang berubah saja. Bukti lama tidak membuktikan source baru.
4. Audit auto-sign dan signed frontend ABI/mobile/desktop. Browser acceptance dibatalkan, bukan PASS.
5. Simulasi release exact source tanpa broadcast hanya setelah gate yang diperlukan selesai. Manifest tetap development-incomplete dan broadcast_authorized=false.

Tidak ada perbaikan SC, perubahan parameter ekonomi, aktivasi reward, pengujian tambahan atau deployment dalam checkpoint dokumentasi ini.
