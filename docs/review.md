# Growhaven — reviewer guide

Growhaven is a 3D life, farming and business simulation developed by DXJ Labs. Four professions create a shared economy: cultivate crops, care for livestock, prepare meals, manufacture equipment and trade. Gno contracts enforce supported production, inventory, ownership and settlement instead of relying on the 3D client to grant goods.

## Review entry points

| Resource | Link or status |
| --- | --- |
| Game | [Play Growhaven](https://growhaven-pi.vercel.app/) |
| Source | [Public repository](https://github.com/ntfound-dev/Growhaven) |
| Testnet World | [Configured Onyx V013 realm](https://onyx.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1_3) |
| Testnet Market | [Configured Onyx V013 market](https://onyx.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_market_v0_1_3) |
| Mainnet | Not verified in this review |
| Demo video | In preparation; no published link claimed |

Source inspection on December 13, 2026: the default source route remains V013 on Onyx; V015 remains gated. Realm links identify configured paths, not a fresh live verification. See [release routing](../app/chain/release-route.mjs) and [dated evidence](teknis/current-status.md).

## Suggested walkthrough

1. Explore the game locally without a wallet or connect Adena on the supported Onyx route with testnet gas.
2. Create a character and follow the selected release's onboarding requirements.
3. Plant, water, wait, harvest and sell a crop. Compare confirmed inventory and Coin before and after the transactions.
4. Explore the four workplaces and village; inspect recipes, animal care, inventory and trading.
5. Where the selected release supports it, test a trade with an independent second account. Check the quote, approve the exact transaction and verify both accounts' resulting state.

Follow the [gameplay guide](growhaven-3d.md). A local simulation is not evidence of an on-chain transaction.

## Technical quality (40%)

| Area | Evidence |
| --- | --- |
| Genuine Gno state | [Architecture](teknis/architecture.md), [release assembly](teknis/contracts.md), [API reference](teknis/contract-api.md) |
| Ownership and settlement | [Market security](teknis/marketplace.md), [wallet authorization](teknis/wallet-autosign.md) |
| Reproducibility | [Local setup](teknis/local-development.md), [tests](../tools/tests/README.md), [deployment gates](teknis/deployment.md) |
| Historical CI | [Frontend #345](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417835), [Browser #616](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417825), [V013 #135](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417814) |

Historical runs are recorded as successful in the release log. They are commit-specific, not certification of the current candidate, mainnet or economic parity. No independent security audit is claimed.

## User appeal (20%)

Walkable 3D spaces, mobile controls, home recovery, production and player trade. See the [player guide](growhaven-3d.md) and [professions](professions.md). Real wallet and physical-device verification remain release gates.

## Creativity (20%)

Four professions produce complementary goods and services. Character needs create demand for food; equipment and maintenance connect businesses. Contract-backed ownership and settlement complement the 3D experience. See [economy](grow-currency.md) and [NFTs](nft.md).

## Docs and demo (20%)

The [documentation index](README.md) separates player guidance, technical references and business plans. A verified deployment and working demo are required; plans do not substitute for evidence.

## Submission requirements

Under the December 11, 2026 update, mainnet and testnet deployments are required, along with public source and a demo. Deadline: December 18, 2026, 01:00 UTC (09:00 WITA). Add the verified mainnet gnoweb URL and exact realm/package path to the top of the DoraHacks build details. See [event rules](https://dorahacks.io/hackathon/gnome-tavern/detail).

Mainnet game deployment does not authorize a token sale. Revised Coin economics and GROW mechanisms remain separate release decisions.

[Game design](game-design.md) · [Market positioning](market-analysis.md) · [Business model, GTM and retention](business-model.md) · [Roadmap](roadmap.md)
