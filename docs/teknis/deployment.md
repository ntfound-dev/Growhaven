# Testing and deployment

For workstation setup, Redis integration and native Gno tests, follow [local development and testing](local-development.md). Node.js 24 recommended.

```sh
npm ci
npm run check
npm run build
```

Focused estate test: `node --test tools/tests/frontend/world/growhaven-estate-rendered-access.test.mjs`. Frontend, browser acceptance and V013 route CI are relevant frontend gates. Do not weaken assertions. Legacy tests and million-player benchmarks need not be repeated for unrelated documentation or UI changes.

## Onyx V015

1. Prepare the bundle and manifest for the reviewed commit.
2. Run candidate CI and World/Market simulations.
3. Review the results and obtain separate deployment approval.
4. Verify the receipt, live status, published source, actor, market initialization and session policy.
5. Only then consider enabling the candidate route and running acceptance.

[World deploy](../../.github/workflows/deploy-v015-world.yml) · [Market deploy](../../.github/workflows/deploy-v015-market.yml) · [Public activation](../../.github/workflows/v015-public-activation.yml) · [Verifier](../../tools/release/verify/check-v015-public.mjs)

The historical Onyx deployment inventory is a manual read-only diagnostic. Transient RPC reads are retried once; unavailable or mismatched proof still fails verification.

GPAS approval alone does not establish live status. Do not automatically resend after an RPC failure or ambiguous broadcast. Never overwrite an old realm.

## Vercel

Check the build, applicable CI and deployment SHA at the [production alias](https://growhaven-pi.vercel.app/). A GitHub commit is not deployment proof. Record actual results in [release status](current-status.md).

[Historical benchmarks](legacy/v013-scale-benchmarks.md).
