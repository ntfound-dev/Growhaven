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

Kontrak TGROW membutuhkan controller dan registrar berbeda, keduanya require_auth pada constructor, serta launch timestamp masa depan. CLI 26.0.0 deploy/wasm.rs membuang signer tambahan pada constructor dan memanggil sim_sign_and_send_tx dengan daftar signer kosong. Jangan mengubah kontrak untuk melewati ini. Skrip terpisah memakai SDK Python 17.0.2, controller adalah source plan dan registrar identitas berbeda. Gunakan akun Testnet lokal saja. Kunci dibaca dari penyimpanan CLI ke memori proses SDK setelah konfirmasi, tidak ditampilkan atau disimpan ke manifest.

    stellar keys generate gh-registrar --network testnet --fund
    python3 -m venv "$HOME/gh-stellar-venv"
    source "$HOME/gh-stellar-venv/bin/activate"
    python -m pip install stellar-sdk==17.0.2

Pilih launch timestamp masa depan (contoh 7 hari dari waktu sekarang, simpan nilai untuk kedua perintah):

    LAUNCH=$(python -c 'import time; print(int(time.time())+7*86400)')
    python tools/release/stellar/deploy_grow.py \
      --source gh-testnet --registrar gh-registrar --launch "$LAUNCH" \
      --wasm "$HOME/growhaven-wasm/grow_stellar.wasm" \
      --manifest "$HOME/growhaven-testnet/manifest.json"

Review plan lalu ulangi perintah identik dengan --submit. Konfirmasi TESTNET TGROW. Upload WASM, simulate create_contract_v2, tanda tangani auth registrar dan envelope controller, cek hasil, hash, distribution_config, dan reserve. Jangan aktifkan settlement token/conversion sampai lolos audit.

Referensi: https://github.com/stellar/stellar-cli/blob/v26.0.0/cmd/soroban-cli/src/commands/contract/deploy/wasm.rs dan https://stellar-sdk.readthedocs.io/en/stable/api.html#auth. Helper TGROW sudah disiapkan, tetapi belum diuji terhadap RPC. Jangan menganggap script telah lolos integrasi atau deploy telah berhasil.

## Setelah core deploy

- Simulasi username_available, create_character dan start_profession untuk empat akun testnet yang berbeda; catat fee, resource, hash dan receipt.
- Verifikasi Player, Coin, ranking dan produksi, penolakan tanpa auth, dan rollback. Jangan mengklaim live gameplay sebelum adapter wallet/ScVal dan frontend terhubung.
- Manifest ID bersifat network-specific. Testnet reset/TTL dapat menghapus atau mengarsipkan instance.
- Gno tidak berubah. Skrip belum dieksekusi terhadap Testnet; tidak ada deployment yang dilakukan melalui commit ini.

## Deployment core melalui GitHub Actions

Workflow Stellar Testnet Core Deployment menggunakan artefak CI 49786301313 yang sudah lulus, memverifikasi hash, membuat identitas disposable khusus Testnet melalui Friendbot, lalu deploy lima kontrak gameplay dengan konfigurasi Disabled. Run pertama dipicu oleh permintaan deployment tercatat pada tools/release/stellar/requests/2026-12-16-core.json; run berikutnya manual. Tidak menjalankan benchmark atau compile ulang. Identitas deployer tidak dipertahankan atau dipublikasikan karena kontrak core tidak memiliki otoritas deployer mutable. Jika gagal, manifest publik memperlihatkan progres; run baru menggunakan alamat baru. Jangan mengklaim TGROW live dari manifest core: alamat TGROW yang diprediksi menggunakan deployer disposable tidak dapat dipakai kemudian. Untuk TGROW diperlukan rencana terpisah dengan controller dan registrar persisten yang dimiliki operator. Tidak ada secret di artifact. Deployment frontend tetap terpisah.

## Deployment terverifikasi (16 Desember 2026, 13:02 UTC)

[Run 49802669796](https://github.com/ntfound-dev/Growhaven/actions/runs/49802669796) berhasil: lima upload, lima deployment, verifikasi hash on-chain dan binding. Konfigurasi Settlement/Review Disabled. World [CBPSKUQ5R3MPG237LJL3WPV3H4GGVF3GABUXYA65JJKU6XG7TJSTPO7D](https://lab.stellar.org/r/testnet/contract/CBPSKUQ5R3MPG237LJL3WPV3H4GGVF3GABUXYA65JJKU6XG7TJSTPO7D); Rules CBO3F2D7B4B6PXYT332JC7LZT7GG77TG3LUI55J2QDMBLXSLSTOSJGM5; Ranking CDREK5NKXEZ2KB25OX3DIKKUNQHMYRTJ67YKCCUW5E2HAU5TJWPR5TZI; Settlement CAH5OJEBEAMNFRQOAVKTHFRAHMIHMUG7OGFZZJM5M22MVBNGRCPI5K2O; Commerce CA5FJNEBTBKUSK567WWWI2FF6GVR753QEB3NRZEA2N2R33AFVB5JTYZQ. TGROW belum dideploy.

Smoke Testnet terpisah menggunakan manifest CI yang sama, SDK Python 17.0.2, ScVal bertipe eksplisit, empat identitas disposable dan transaksi bertanda tangan. Target: create/starter empat profesi, NFT, rank, replay simulation, produksi dan refund order; rekam hash, ledger, min resource fee dan charged fee. Tidak ada benchmark panjang, redeployment, atau perubahan frontend. Hasil smoke belum terverifikasi saat dokumentasi ini dibuat.
