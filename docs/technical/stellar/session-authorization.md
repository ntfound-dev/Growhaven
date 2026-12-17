# Otorisasi sesi Stellar — rancangan, belum aktif

## Keputusan saat ini
World Testnet yang aktif menggunakan `actor.require_auth()`. Transport browser menerima classic G-account, mensimulasikan World, hanya mengizinkan source-account credentials, memeriksa fee, lalu meminta persetujuan dan tanda tangan envelope. Varial SEP-43 signTransaction, signMessage, dan signAuthEntry bukan bukti dukungan kebijakan sesi yang dapat dicabut. Bukti SEP-53 untuk chat sama sekali tidak memberikan hak transaksi. Karena itu mode manual tetap wajib.

Menambahkan signer akun klasik dengan SetOptions tidak membatasi kontrak/opcode atau kedaluwarsa secara aman. Jangan menggunakan mekanisme itu, mengimpor seed wallet, menyimpan secret wallet, memakai session timer lokal sebagai otorisasi, atau menyamakan WalletConnect session dengan izin pengeluaran.

## Kandidat implementasi
Evaluasi OpenZeppelin Stellar Smart Accounts dengan verifier dan policy on-chain serta SDK yang dipin, di lab Testnet terpisah. Audit spesifikasi protocol dan WASM aktual sebelum deploy. Kontrak account dapat memeriksa konteks otorisasi Soroban. Alamat C-account berbeda dari G-account; state pemain dan NFT di World terikat owner. Jangan membuat akun baru otomatis untuk pemain lama atau mengklaim migrasi aset didukung. Kaji skema migration dengan eksplisit, terpisah dari release World aktif. Transport juga perlu dukungan account contract, fee payer/sponsor, auth entry dan receipt lintas signer; tidak boleh mengendurkan validasi source-account sekarang.

## Acceptance policy (wajib on-chain, bukan JS saja)
- Pilihan sesi 20 / 30 / 60 menit; expiry mengikuti ledger timestamp, bukan jam perangkat. Session key baru untuk tiap grant; batas expiry tidak boleh diperpanjang tanpa izin pemilik.
- Bind chain/network, World contract ID, account owner, session key, dan version. Decode `execute(actor, opcode, args)` termasuk tipe serta batas argumen; mengizinkan method execute saja tidak cukup.
- Mulai dari allowlist konservatif: perawatan produksi berbiaya nol atau bounded (setelah audit biaya aktual), operasi hanya untuk aset sendiri. Semua nested invocation harus diverifikasi; jika tidak dikenal, tolak. Tidak ada transaksi native payment, transfer NFT, listing/pembelian, order/barter, referral, staking/konversi, pengubahan signer/policy, upgrade, atau arbitrary contract calls dalam grant awal.
- Batas jumlah operasi dan anggaran fee kumulatif wajib; sponsorship/relayer harus membatasi fee sendiri. Nilai final ditentukan berdasarkan smoke test dan persetujuan pemain, bukan hardcode tanpa evaluasi.
- End Session: stop signer lokal segera, cabut grant on-chain dengan otorisasi owner, tampilkan pending sampai receipt confirmed; tidak mengklaim revoke berhasil jika belum dikonfirmasi. Expiry tetap enforced jika offline.
- Tidak menyimpan private key utama. Session credential ephemeral; jika diperlukan persistence, desain custody terpisah dan audit threat model. Disconnect, perubahan account/network, reload atau konflik journal menghentikan penggunaan sesi. Semua pending tx tetap memerlukan receipt; jangan auto-resubmit.

## Gate sebelum aktivasi
Unit dan integration: expiry boundary, revoke, replay/nonce, opcode dan argumen ilegal, nested call, akun/jaringan berbeda, fee cap, exhausted quota, dua tab, timeout/RPC lost response, recovery dan transaksi sesudah End Session. Testnet: deploy lab, periksa code hash, grant nyata, aksi sah, aksi terlarang, expiry, revoke, dan uji wallet HP/PC. Audit eksternal sebelum mainnet. Jangan mengubah Gno/Adena.

Referensi:
- https://stellar.github.io/js-stellar-sdk/guides/07-contract-auth/
- https://docs.openzeppelin.com/stellar-contracts/accounts/signers-and-verifiers
- https://stellar.org/blog/foundation-news/stellars-composable-auth-model
- https://github.com/stellar/stellar-protocol/blob/master/ecosystem/sep-0043.md
