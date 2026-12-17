# Arsitektur Stellar / Soroban

Status 17 Desember 2026: lima kontrak gameplay live di Testnet, 19 transaksi bertanda tangan dan 53 pemeriksaan lulus. TGROW dan integrasi wallet browser belum selesai. [Status dan ID](current-status.md), [verifikasi](testnet-verification.md).

```mermaid
flowchart TD
    UI[Shared Growhaven 3D client] --> N[Explicit network selection]
    N --> G[Gno adapter - existing]
    G --> O[Adena / Onyx]
    N --> S[Stellar adapter - integration pending]
    S --> W[World - deployed]
    W --> R[Rules]
    W --> K[Ranking]
    W --> C[Commerce]
    W --> T[Settlement - Disabled]
    T -. future separate authorization .-> X[TGROW - not deployed]
```

| Modul | Tanggung jawab |
|---|---|
| World | Identitas, profesi permanen, NFT, Coin, produksi, inventori, otorisasi, escrow |
| Rules | Katalog dan perhitungan produksi/policy |
| Ranking | Ranking dengan binding World |
| Commerce | Lifecycle order/barter, World tetap pemilik escrow |
| Settlement | Staking, custody dan pembayaran; konfigurasi Disabled pada deployment ini |
| TGROW | Token uji SEP-41, reserve tetap 100 juta, dua otoritas constructor; belum deployed |

World menggunakan `execute(actor, opcode, args: Vec<Val>)`. 78 logical mutation routes memakai numeric ABI stabil; tidak boleh renumber atau memakai JSON generik tanpa tipe ScVal. Read methods dan modul dibedakan melalui [routes.mjs](../../../packages/wallet/stellar/routes.mjs). [ABI](../../../contracts/stellar/ABI.md) dan [arsitektur source](../../../contracts/stellar/ARCHITECTURE.md) memuat detail serta riwayat keputusan.

## Pemisahan jaringan dan integrasi berikutnya

Gunakan satu aset/scene 3D bersama. Pisahkan network, wallet, account, contract ID, schema baca, session, cache, pending transaction journal dan error recovery. State authoritative adalah chain yang dipilih; browser/Redis tidak memberi ownership. Jangan reuse kunci Gno untuk Stellar atau menganggap Coin/NFT/GROW lintas jaringan dapat dipindah. Tidak ada bridge atau supply GROW kanonik kedua yang disetujui.

Adapter harus memvalidasi network passphrase dan contract manifest, encode ScVal sesuai opcode, simulate, tampilkan biaya dan minta persetujuan wallet, submit, tunggu receipt SUCCESS, baca ulang state. Jangan menganggap tanda tangan envelope sama dengan Soroban authorization. Jangan mengaktifkan auto-sign tanpa desain session/delegasi yang diverifikasi. Pertahankan Gno Onyx V0.1.3 tanpa perubahan.

## Bukti dan batasan

Empat profesi telah menyelesaikan enrollment dan satu siklus produksi per profesi via SDK; NFT dan ranking diperiksa; order create/cancel refund berhasil. Bukan demo gameplay browser, bukan seluruh fitur pasar atau profesi. Audit internal, TTL dan restore masih membutuhkan verifikasi jaringan; [audit](../../../contracts/stellar/AUDIT.md) menjelaskan risiko Sybil, custody dan release gate. Gunakan pustaka yang dipin; audit OpenZeppelin tidak menggantikan audit integrasi Growhaven. Referensi: [Stellar developers](https://developers.stellar.org/), [OpenZeppelin Stellar Contracts](https://docs.openzeppelin.com/stellar-contracts).
