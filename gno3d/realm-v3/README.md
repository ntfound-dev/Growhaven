# World V3 — unified realm candidate

Deployment and activation verified on Onyx; independent source proof and signed public player tests remain pending. Package: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world`. See deployment evidence below. Valley and Economy packages are untouched and have independent ledgers. No balance migration.

World extends the Economy V2 implementation in one versioned package: profession production, escrow, NPC quotas, weekly top-ten boards based on completed actions, basic needs and an example unique productive hen. Quest Board reads existing Order and OrderCount, not a separate ledger. Community score is limited to one settled trade per unordered account pair per week; this is not Sybil resistance. Epoch uses Unix seven-day intervals (not calendar Monday). No score or token reward mint. Needs decline only on successful work, never while offline. Free recovery remains available; no efficiency penalty yet. Egg and milk consumption deduct inventory. Hens cost 12 internal Coin, max three owned, feed consumes corn, collection produces two eggs after 60 seconds; ownership transfer only while idle to claimed accounts. IDs are realm-local; not an interoperable NFT standard. No native payment, token, bridge, Chef, Craftsman, or realtime presence. Pricing and tuning provisional.

`gno test -v .` and `bash script/gno-economy-local-smoke.sh world` are acceptance gates; see CI, not this file, for actual results. V3 UI and public verification are not yet enabled. See [technical documentation](../../docs/teknis/legacy/world-realm.md).

## 2 December 2026 — World V3 Onyx activation confirmed

- Network: `onyx-1`; realm: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world` ([Gnoweb](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world)).
- [Exact source CI](https://github.com/ntfound-dev/Growhaven/actions/runs/46895888695) passed on `838a0faf11c501a499c09c9579aab663830e4df0`.
- [Deployment run 46896113969, attempt 2](https://github.com/ntfound-dev/Growhaven/actions/runs/46896113969): committed addpkg at block 1574173, public tx hash `SPRRFxgU56lfUmUyVcszVvFHYKd5BDAx5B3zhgsVxw8=`, 14:26:27 UTC (22:26 WITA).
- Metadata changed from inert to live at check 7/12 (14:26:58 UTC); live read checks passed for FarmCount, OrderCount and AssetCount. Workflow completed successfully. No redeployment required.
- Independent public source/receipt comparison, actual public player transactions and World frontend integration remain pending. This is not proof of all gameplay being live in the browser. Valley and Economy remain separate ledgers; V2 activation has not been rechecked in this update.
