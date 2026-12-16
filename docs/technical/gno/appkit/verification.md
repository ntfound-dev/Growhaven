# Verification and release gates

Evidence checked on 16 December 2026. The results below concern the exact commits and workflows; they are not an independent audit or evidence of actual public wallet signing.

## Source and CI history

| Commit | Change | Evidence |
| --- | --- | --- |
| [cb47853](https://github.com/ntfound-dev/Growhaven/commit/cb47853099216079ae3b5c5e4af2fb704c1299d3) | Native Adena transport shared with application | [Browser acceptance](https://github.com/ntfound-dev/Growhaven/actions/runs/49685604670), 12/12 after rerun |
| [7044ee5](https://github.com/ntfound-dev/Growhaven/commit/7044ee5378fa7ebc138b3e986f387cd49077c573) | Connection-only AppKit package | [Wallet AppKit](https://github.com/ntfound-dev/Growhaven/actions/runs/49688930169), success |
| [52247fe](https://github.com/ntfound-dev/Growhaven/commit/52247fe831685c1f970baa77226a4ed0927d880b) | Move wallet to packages/wallet | [Wallet AppKit](https://github.com/ntfound-dev/Growhaven/actions/runs/49689975205), success |
| [386351f](https://github.com/ntfound-dev/Growhaven/commit/386351fe51c08496d039fb20f8dfd6c51a919ceb) | Explicit wallet build and account page integration | [Wallet AppKit](https://github.com/ntfound-dev/Growhaven/actions/runs/49690588431), success |
| [f488a70](https://github.com/ntfound-dev/Growhaven/commit/f488a7059e336d754214906bc594a31932a4debc) | Pin verified wallet dependencies | Lockfile committed; not a new runtime implementation |

The latest successful wallet job produced these log assertions:

```text
PASS Growhaven AppKit modal and native read-only handoff desktop
PASS Growhaven AppKit modal and native read-only handoff mobile
PASS production onboarding AppKit mobile handoff
```

Bundle reported by Vite: 3,346.20 kB uncompressed, 801.68 kB gzip estimate. Actual transfer size and real device performance may differ. The bundle is lazy-loaded.

## Reproduce

Install the root and wallet dependencies with npm ci, build the wallet-enabled frontend, install Chromium via the repository's frontend installer, and run:

```sh
npm ci --include=dev
npm ci --prefix packages/wallet --include=dev
npm run build -- --wallet
bash tools/script/frontend/install-chromium.sh
REOWN_PROJECT_ID=YOUR_PUBLIC_PROJECT_ID node tools/tests/wallet/appkit-browser.mjs
```

The script starts its own servers, uses disposable injected Adena and read-only RPC fixtures, checks the native modal, confirms one approval and the expected chain/account handoff, rejects resume after account invalidation, and asserts zero signing and game writes. The additional mobile test uses the generated production-style onboarding page, not just an isolated modal. No real account funding is needed.

Source: [browser test](../../../../tools/tests/wallet/appkit-browser.mjs), [fixture](../../../../tools/tests/wallet/fixture.html), [workflow](../../../../.github/workflows/wallet-appkit.yml).

## Release checklist

- [x] Port connection-only adapter and isolate package.
- [x] Verify relocated package build and fixture modal on desktop/mobile.
- [x] Verify generated onboarding page's mobile handoff with fixtures.
- [x] Commit dependency lockfile.
- [ ] Verify all browser regression workflows for account-page integration.
- [ ] Enable wallet-specific production install/build configuration.
- [ ] Verify the public domain is serving the intended commit and bundle.
- [ ] Exercise physical Adena on supported desktop/mobile browsers, including refusal, slow response and account/network change.
- [ ] Validate original manual transaction and auto-sign paths using a disposable testnet wallet and explicit consent.
- [ ] Confirm Stellar adapter separately; it is currently not implemented.

At the last public deployment check before this documentation update, production used `cb47853`; AppKit was not activated there. Do not represent the fixture evidence as a live signing or mainnet test.
