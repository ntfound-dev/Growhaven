# Wallet dan auto-sign

Adena terikat pada akun, chain dan realm. Validasi ulang sebelum pengiriman.

Sesi kandidat V015 memerlukan proof release, profesi yang diklaim dan persetujuan eksplisit. Default 10 menit, anggaran 500.000 ugnot (0,5 GNOT testnet). Hanya action allowlist yang boleh didelegasikan. Pembelian paket GROW dan perdagangan NFT/market yang memerlukan review tetap manual.

Kunci signer hanya di memori. End session harus mengikuti hasil pencabutan yang terkonfirmasi; signer yang dibuang tidak boleh aktif kembali.

Pending: catat permintaan sebelum approval atau broadcast, periksa hash dan tinggi blok, lalu refresh. Jika hash hilang, periksa riwayat Adena. Jangan resend otomatis. Bedakan receipt grant, revoke dan gameplay.

Source: [gameplay-session](../../gno3d/chain/gameplay-session.mjs), [pack-wallet-v015](../../gno3d/chain/pack-wallet-v015.mjs), [pending journal](../../gno3d/chain/pending-journal.mjs).

[Riwayat kompatibilitas perangkat](legacy/device-compatibility.md).
