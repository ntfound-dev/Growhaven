# Growhaven World — canonical contract source

This is the canonical source for the next World package. Check the current release status in the documentation. It is the single source of truth for new contract work. Existing public World source remains immutable under `contracts/gno/legacy/realm-v3`; historic scratch continuation remains under `contracts/gno/legacy/world-continuation`. Do not modify those to implement new features.

| File | Responsibility |
|---|---|
| farm.gno / valley.gno | Farm identity, state, wheat and stable snapshots |
| profession.gno / production.gno | Four professions, specialization, corn, vegetables, production, equipment, recipes, decoration and inventory |
| continuation.gno | Land, facility and warehouse capacity, business lifecycle, wood, cooking/crafting, barter, quests, Coin supply |
| market.gno / leaderboard.gno | Orders, atomic settlement, refunds, weekly scores |
| needs.gno / social-assets.gno | Needs, leisure, finite seasonal quest, productive cows |
| assets.gno / productive-nft.gno | Productive animal state and single GRC721 ownership ledger |

Run `gno test -v .` in this directory with the pinned Gno toolchain, or run the full CI including `bash script/gno-continuation-local-smoke.sh full` on a disposable local node. The release copier validates the module and exact file set, never rewrites source. No public signing in CI. Follow the documented release gates before deploying. The fresh ledger does not migrate old player balances. See [current status](../../../docs/technical/gno/current-status.md) for evidence and outstanding gates.

## Documentation

- [Current status and release gates](../../../docs/technical/gno/current-status.md)
- [Contract audit and test evidence](../../../docs/teknis/legacy/canonical-world-audit.md)
- [Scalability](../../../docs/teknis/legacy/scalability.md)
- [Historical contract README notes](../../../docs/teknis/legacy/archive/canonical-world-readme-history.md)

Development updates belong in `docs/`, not this README.
