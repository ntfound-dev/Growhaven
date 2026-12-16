# Deployment manual Stellar Testnet

Tidak perlu membangun ulang WASM di PC. Gunakan [artefak CI yang telah lulus](https://github.com/ntfound-dev/Growhaven/actions/runs/49786301313) bernama stellar-contract-build. Ekstrak enam file .wasm ke satu folder. Pastikan build-report.json cocok dengan hash artefak. Jangan menjalankan benchmark panjang.

## Persiapan (Linux x86_64 atau WSL)

Gunakan Stellar CLI 26.0.0 dari rilis resmi https://github.com/stellar/stellar-cli/releases/tag/v26.0.0. Pada Termux Android, binary Linux x86_64 tidak berjalan langsung; gunakan PC/WSL atau lingkungan Linux yang kompatibel. Python 3 diperlukan, tanpa dependensi pip untuk core.

    stellar --version
    stellar keys generate gh-testnet --network testnet --fund
    stellar keys address gh-testnet

Gunakan akun baru khusus Testnet; jangan kirim seed/private key ke chat, GitHub atau log. Friendbot menyediakan XLM pengujian; tidak ada biaya XLM mainnet. Jangan generate ulang alias yang sudah digunakan. Skrip memeriksa RPC resmi dan passphrase Test SDF Network ; September 2015, tanpa pilihan mainnet.

## Rencana dan deploy core

Dari root repo, sesuaikan path artefak:

    python3 tools/release/stellar/deploy_testnet.py \
      --source gh-testnet --wasm-dir "$HOME/growhaven-wasm" \
      --manifest "$HOME/growhaven-testnet/manifest.json"

Ini hanya membaca RPC, memeriksa ukuran, membuat salt dan prediksi alamat serta manifest. Belum mengirim transaksi. Cocokkan enam hash dengan build-report.json. Simpan manifest (tidak mengandung secret). Jika benar, ulangi dengan --submit:

    python3 tools/release/stellar/deploy_testnet.py \
      --source gh-testnet --wasm-dir "$HOME/growhaven-wasm" \
      --manifest "$HOME/growhaven-testnet/manifest.json" --submit

Konfirmasi TESTNET secara lokal. Upload dan deployment dipisahkan. Rules → Ranking → Settlement Disabled → Commerce → World dengan Review Disabled. Setelah masing-masing deployment, cek instance hash dari RPC, lalu semua binding dua arah dan conversion disabled. Skrip tidak otomatis mengubah konfigurasi frontend.

Jika gagal, jangan hapus manifest atau mengganti salt. Baca transaction hash di output Stellar CLI, cek explorer, hash dan ledger. Jika instance belum ada dan status submitting, skrip berhenti secara aman; hanya setelah memastikan transaksi gagal/tidak pernah diterima, ubah status baris itu kembali ke planned. Jika sebelumnya verified tetapi instance hilang, periksa archival atau reset, bukan membuat kontrak pengganti secara otomatis. Jangan menjalankan dua instance skrip dengan manifest yang sama.

## TGROW: deployment terpisah

Kontrak TGROW membutuhkan controller dan registrar berbeda, keduanya require_auth pada constructor, serta launch timestamp masa depan. CLI 26.0.0 deploy/wasm.rs membuang signer tambahan pada constructor dan memanggil sim_sign_and_send_tx dengan daftar signer kosong. Jangan mengubah kontrak untuk melewati ini. Gunakan deployment multisigner melalui SDK dengan kedua otorisasi Soroban (bukan sekadar tanda tangan envelope), source account controller atau akun deployer sesuai rencana. Gunakan salt TGROW dari manifest, pastikan source sama dengan rencana. Upload WASM TGROW terpisah; simulate create_contract_v2(controller, registrar, launch), sign setiap auth yang diminta, sign envelope, submit, cek SUCCESS, hash dan distribution_config. Jangan aktifkan settlement token/conversion sampai lolos audit.

Referensi: https://github.com/stellar/stellar-cli/blob/v26.0.0/cmd/soroban-cli/src/commands/contract/deploy/wasm.rs dan https://stellar-sdk.readthedocs.io/en/stable/api.html#auth. Tahap TGROW belum diotomatisasi atau diuji terhadap RPC.

## Setelah core deploy

- Simulasi username_available, create_character dan start_profession untuk empat akun testnet yang berbeda; catat fee, resource, hash dan receipt.
- Verifikasi Player, Coin, ranking dan produksi, penolakan tanpa auth, dan rollback. Jangan mengklaim live gameplay sebelum adapter wallet/ScVal dan frontend terhubung.
- Manifest ID bersifat network-specific. Testnet reset/TTL dapat menghapus atau mengarsipkan instance.
- Gno tidak berubah. Skrip belum dieksekusi terhadap Testnet; tidak ada deployment yang dilakukan melalui commit ini.
