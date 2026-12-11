# Pengujian dan deployment

Node.js 24 direkomendasikan.

```sh
npm ci
npm run check
npm run build
```

Uji terarah fasilitas: `node --test tests/growhaven-estate-rendered-access.test.mjs`. CI frontend, browser acceptance dan V013 route merupakan gate frontend. Jangan melemahkan assertion. Pengujian legacy dan benchmark sejuta pemain tidak perlu diulang untuk dokumentasi atau UI yang tidak memengaruhinya.

## Onyx V015

1. Siapkan bundle dan manifest sesuai commit.
2. Jalankan CI kandidat dan simulasi World/Market.
3. Review, lalu minta persetujuan deployment terpisah.
4. Verifikasi receipt, status live, source publik, actor, inisialisasi market dan kebijakan sesi.
5. Baru pertimbangkan membuka rute kandidat dan menjalankan acceptance.

[World deploy](../../.github/workflows/deploy-v015-world.yml) · [Market deploy](../../.github/workflows/deploy-v015-market.yml) · [Public activation](../../.github/workflows/v015-public-activation.yml) · [Verifier](../../release-tools/check-v015-public.mjs)

GPAS passed tidak membuktikan status live. Jika RPC gagal atau broadcast ambigu, jangan ulang otomatis. Jangan menimpa realm lama.

## Vercel

Periksa build, CI dan SHA deployment pada [production alias](https://growhaven-pi.vercel.app/). Commit GitHub bukan bukti deployment. Catat hasil aktual di [status](current-status.md).

[Benchmark historis](legacy/v013-scale-benchmarks.md).
