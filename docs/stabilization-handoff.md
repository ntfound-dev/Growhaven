# Stabilization checkpoint

Base commit c1715d15. The fertilizer source-text regression was reproduced on the clean checkout. The particle renderer now samples around the worker and the replacement test compares landing positions along both aisles. A rejected request stops the visual action. Wallet acceptance opens the visible Wallet control, checks explicit consent and counts fixture submissions.

Local validation: 12 farm tests passed and npm run check passed. Browser, CI and device results are recorded separately. No public signing. Continue with responsive launcher and HUD verification.

## 6 December 2026 · UI and browser verification

The launcher now uses photographs captured from the rendered game and the two existing avatar models. The World Full objective lives in the journal. Main menu is under Wallet. The shared bag retains authoritative Coin, seed and crop totals. Opening a gameplay-session dialog suspends movement and closing it returns focus to Wallet.

Checked locally with pinned Playwright and Three.js: commercial planting, watering, fertilizer and harvest changed world coordinates, displayed the appropriate tools and tolerated fixture rejection. Each action produced one fixture request after repeated input. Wallet consent, modal input and bag focus restoration passed. The mobile portrait visual acceptance shard passed. The first all-shards local run timed out during desktop navigation. Full exact-commit CI remains the release gate.

[Viewport comparisons](evidence/world-full-ui/) cover 360×800, 390×844, 430×932, 844×390, 768×1024, 1280×720 and 1440×900. Columns show before and after; rows show launcher, farm, Wallet and pending. Values and addresses in screenshots are fixtures. Read-only Onyx RPC returned chain onyx-1, height 1654696 and World Full FarmCount 1. Real player receipts, physical Android performance and the reported 11 Coin remain unverified.

## Frontend packaging

The local UI checkpoint is ee86ef7 followed by 0d63404 on main. Full CI for 0d63404 identified a path-filter mismatch. The next build explicitly runs both suites for shared modules and packaging changes and validates that routing. The static output now contains the game under dist/gno3d and the root redirect. Vercel still discovers the presence function under api. Development serving uses the same public-path allowlist. Dependencies are pinned in the npm lockfile.

Verified a clean npm ci, 208 passing JavaScript tests, workflow policy checks, two matching SDK bundle hashes, and the bundled SDK in Chromium. Local HTTP returned 200 for the launcher, farm, Village, NFT catalog and SDK. Docs, package lock, contracts and Git metadata returned 404. Direct handler testing returned 405 on GET for presence. These results concern the local build. Check the deployed API and production alias after exact-commit CI.
