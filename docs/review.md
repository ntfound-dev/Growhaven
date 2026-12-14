# Growhaven — reviewer guide

Growhaven is a 3D life, farming and business simulation developed by DXJ Labs. Four professions create a shared economy: cultivate crops, care for livestock, prepare meals, manufacture equipment and trade. Gno contracts enforce supported production, inventory, ownership and settlement instead of relying on the 3D client to grant goods.

## Release policy and judging scope

Growhaven prioritizes verifiable testnet development. The project owner has chosen not to rush a real-value Gno mainnet deployment while deployment funding, technical support and independent security review are insufficient. This is a safety and resource decision, not an exemption from Gnome Tavern's mainnet rule. No claim of eligibility or mainnet readiness is made. The existing Gno route remains available independently of the proposed Stellar work.

This guide retains Gnome Tavern's historical judging criteria below. [Stellar Full Orbit preparation](#stellar-full-orbit-preparation) is a separate prospective entry, not a claim of an implemented Stellar integration.

## Review entry points

| Resource | Link or status |
| --- | --- |
| Game | [Play Growhaven](https://growhaven-pi.vercel.app/) |
| Source | [Public repository](https://github.com/ntfound-dev/Growhaven) |
| Testnet World | [Configured Onyx V013 realm](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1_3) |
| Testnet Market | [Configured Onyx V013 market](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_market_v0_1_3) |
| Testnet GROW | [Original GROW](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow) |
| Mainnet | Not verified in this review |
| Demo video | [Growhaven trailer](https://youtu.be/Rf4QXsQKtk8) (owner-provided; availability and full gameplay coverage not independently verified here) |

Source inspection on December 14, 2026: the default source route remains V013 on Onyx; V015 remains gated. V016 was observed inert at 22:07 WITA in the public preflight. The V013 World, Market and GROW were recorded live in the migration inventory. Realm links are not a fresh live verification. See [release routing](../app/chain/release-route.mjs) and [dated evidence](teknis/current-status.md).

## Review the correct release

Use Onyx for the currently configured blockchain route. Local play demonstrates the interface only. V013 and the unified V016 candidate have different onboarding and profession rules; do not treat screenshots or historical CI as proof of the candidate's behavior. The configured testnet realm URLs were not successfully opened during the December 13 documentation review; this is not evidence of either a successful live deployment or a chain outage.

## Suggested walkthrough

1. Explore the game locally without a wallet or connect Adena on the supported Onyx route with testnet gas.
2. On V013, create a character, claim the base farm if needed, plant wheat, water it, wait until ready, harvest and sell the first wheat. Compare confirmed inventory and Coin before and after these transactions.
3. Select an eligible profession and claim its starter entitlement if offered. Use independent accounts or read-only exploration to review other professions; do not assume profession switching is permitted.
4. Visit the village and the chosen workplace, inspect production requirements, complete a supported job and confirm output in inventory.
5. Where the selected release supports it, test a trade with an independent second account. Check the quote, approve the exact transaction and verify both accounts' resulting state.

Follow the [gameplay guide](growhaven-3d.md). A local simulation is not evidence of an on-chain transaction.

## Technical quality (40%)

| Area | Evidence |
| --- | --- |
| Genuine Gno state | [Architecture](teknis/architecture.md), [release assembly](teknis/contracts.md), [API reference](teknis/contract-api.md) |
| Ownership and settlement | [Market security](teknis/marketplace.md), [wallet authorization](teknis/wallet-autosign.md) |
| Reproducibility | [Local setup](teknis/local-development.md), [tests](../tools/tests/README.md), [deployment gates](teknis/deployment.md) |
| Historical CI | [Frontend #345](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417835), [Browser #616](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417825), [V013 #135](https://github.com/ntfound-dev/Growhaven/actions/runs/48705417814) |

Historical runs are recorded as successful in the release log. For deeper technical review, see [module invariants](teknis/invariants.md), [storage](teknis/storage.md), [performance evidence](teknis/performance.md), and [migration gates](teknis/migration.md). They are commit-specific, not certification of the current candidate, mainnet or economic parity. No independent security audit is claimed.

## User appeal (20%)

Walkable 3D spaces, mobile controls, home recovery, production and player trade. See the [gameplay guide](growhaven-3d.md) and [professions](professions.md). Real wallet and physical-device verification remain release gates.

## Creativity (20%)

Four professions produce complementary goods and services. Character needs create demand for food; equipment and maintenance connect businesses. Contract-backed ownership and settlement complement the 3D experience. See [economy](grow-currency.md) and [NFTs](nft.md).

## Docs and demo (20%)

The [documentation index](README.md) separates player guidance, technical references and business plans. A verified deployment and working demo are required; plans do not substitute for evidence. Before submission, verify the supplied video and add the confirmed mainnet URL if available and record the deployed source commit, package path, transaction hash and representative confirmed gameplay transactions in the release status.

## Gnome Tavern submission requirements

Under the December 11, 2026 update, mainnet and testnet deployments are required, along with public source and a demo. Deadline: December 18, 2026, 01:00 UTC (09:00 WITA). Add the verified mainnet gnoweb URL and exact realm/package path to the top of the DoraHacks build details. See [event rules](https://dorahacks.io/hackathon/gnome-tavern/detail).

Mainnet game deployment does not authorize a token sale. Revised Coin economics and GROW mechanisms remain separate release decisions.

[Game design](game-design.md) · [Market positioning](market-analysis.md) · [Business model, GTM and retention](business-model.md) · [Roadmap](roadmap.md)


## Stellar Full Orbit preparation

Prospective testnet entry, December 15, 2026. The existing Gno game and its historical tests predate this event and are baseline work. The proposed new contribution is a genuine Stellar/Soroban gameplay integration; its implementation, tests, contract ID and transaction evidence must be attributable to the event period. Do not present old Gno work as new Stellar work.

Based on the event description supplied by the project owner and the [event listing](https://www.risein.com/programs/stellar-hacks-full-orbit), testnet or mainnet is accepted, the submission deadline is December 29 at 20:00 UTC (December 30 at 04:00 WITA), and judging emphasizes working product (30), innovation (25), market fit (25), and code quality (20). The [official rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules) could not be independently opened during this review; confirm existing-project eligibility, licensing and other conditions with organizers before submission.

| Judging criterion | Planned evidence (not implemented) |
| --- | --- |
| Working product (30) | Stellar testnet contract, wallet connection, production and trade, confirmed receipts, one-command demo |
| Innovation (25) | Shared 3D game with network-specific authoritative state; cross-profession production and settlement on Soroban |
| Market fit (25) | Players seeking cooperative farming and business simulation; actual user testing and feedback, not projected adoption |
| Code quality (20) | Rust/Soroban modules, authorization and accounting tests, reproducible build, documented storage lifetime and recovery |

| Submission gate | Status |
| --- | --- |
| Existing project and event-period contribution | Organizer confirmation pending |
| Open-source repository | Current [license](../LICENSE) is source-available with commercial and redistribution restrictions; open-source requirement unresolved |
| Stellar testnet contract ID and confirmed transaction hashes | Not available |
| Stellar wallet and real gameplay integration | Proposed |
| Setup instructions and single demo command | To be verified after implementation |
| Gno mainnet | Not required by the Stellar event description; separate Gno eligibility issue |

The proposed architecture is documented in the [Stellar integration plan](teknis/stellar.md). No license change, token issuance, bridge, mainnet transaction or Stellar submission is authorized by this guide. Obtain organizer clarification before committing significant resources.
