# Gno module API reference

These pages document source-checked exports. Some pages cover all exports of an inspected module; others explicitly cover selected functions. Release assembly may alter exports, guards and namespaces. Do not use these pages as a verified live ABI. See [release inventory](../api-release-reference.md) and [curated API](../contract-api.md).

## Character and onboarding source modules

- [Character identity](character.md) — 8 exports
- [Free profession starter](starter.md) — 6 exports
- [One-call profession onboarding](onboarding.md) — 2 exports
- [Profession cooperation tasks](profession-tasks.md) — 1 exports
- [Permanent character NFT](character-nft.md) — 7 exports

## Farmer and shared equipment

- [Farmer land crops and field care](farmer.md) — 10 exports (complete source module)
- [Core land actions and irrigation](farm-actions.md) — 13 exports (selected exports)
- [Commercial field compatibility and stock reads](farmer-commercial.md) — 16 exports (selected exports)
- [Typed professional equipment](farmer-tools.md) — 5 exports (complete source module)
- [Equip and unequip professional NFTs](equipment.md) — 3 exports (complete source module)
- [Land expansion and warehouse capacity](land-storage.md) — 3 exports (selected exports)

## Rancher

- [Livestock care and production](livestock-care.md) — 9 exports (complete source module)
- [Livestock breeding and growth](livestock-breeding.md) — 5 exports (complete source module)
- [Feed processing and colony splitting](ranch-feed.md) — 4 exports (complete source module)
- [Ranch expansion and capacity](ranch-estate.md) — 2 exports (complete source module)
- [Apiary ownership and colony care](apiary.md) — 18 exports (complete source module)
- [Manure collection and compost](compost.md) — 4 exports (complete source module)
- [Chicken NFT lifecycle](hens.md) — 3 selected exports
- [Cattle NFT lifecycle](cattle.md) — 3 selected exports

## Chef and service settlement

- [Kitchen ingredients, recipes and equipment](kitchen.md) — 5 exports (complete source module)
- [Chef recipe start and consumption](chef-production.md) — 3 exports (selected exports)
- [Kitchen job settlement and facility capacity](chef-jobs.md) — 8 exports (selected exports)
- [Cafe menu, queues and dining](cafe.md) — 16 exports (complete source module)
- [GROW service offers and settlement](grow-services.md) — 5 exports (complete source module)

## Craftsman and productive NFT traits

- [Workshop materials, installations and services](workshop.md) — 15 exports (complete source module)
- [Crafting jobs and raw wood gathering](craft-jobs.md) — 5 exports (selected exports)
- [Fence NFT fabrication and installation](fence.md) — 4 exports (complete source module)
- [Productive tool endurance](tool-traits.md) — 1 exports (complete source module)
- [Productive estate and livestock traits](estate-traits.md) — 2 exports (complete source module)

## Marketplace and barter

- [Coin orders and escrow](coin-orders.md) — 17 exports (selected exports)
- [World and GROW settlement boundary](market-boundary.md) — 7 exports (selected exports)
- [Barter item escrow](barter.md) — 10 exports (selected exports)
- [GROW fixed-price commodity listings](grow-commodity.md) — 10 exports (complete source module)
- [GROW custom orders and custody](grow-orders.md) — 11 exports (complete source module)
- [Settled GROW trade accounting](grow-trade-telemetry.md) — 1 exports (complete source module)

## NFT ownership, marketplaces and wardrobe

- [Productive NFT ownership and approvals](asset-nft.md) — 29 exports
- [Tool NFT ownership, durability and Coin market](tool-nft.md) — 16 exports
- [Property NFT rights and Coin market](property-nft.md) — 16 exports
- [Farm cart NFT and logistics market](vehicle-nft.md) — 18 exports
- [GROW NFT eligibility and delivery boundary](grow-nft-boundary.md) — 2 exports
- [Cosmetic wardrobe and ownership](cosmetics.md) — 9 exports
- [Fixed GROW packs and delivery eligibility](grow-packs.md) — 7 exports
- [GROW NFT fixed-price marketplace](grow-nft-market.md) — 7 exports

The pages above collectively cover every export in productive-nft.gno, cosmetics.gno and settlement/nft.gno; other NFT-related modules are documented separately.

## Referral and leaderboard

- [Referral registration and history](referral.md) — 2 exports (complete source module)
- [Referral production and trade evidence](referral-activity.md) — 2 exports (complete source module)
- [Manual referral risk review](referral-review.md) — 2 exports (complete source module)
- [Qualification, referral points and achievement NFTs](referral-rewards.md) — 3 exports (complete source module)
- [Order-statistic AVL ranking](ranking.md) — 4 exports (complete source module)
- [Legacy score facade and weekly finalization](legacy-leaderboard.md) — 3 exports (complete source module)

The referral registration page also describes the builder-generated CreateCharacterWithReferral declaration separately from the source export count.

## Original GROW token

- [Original GROW and GRC20 facade](grow-token.md) — 16 exports
- [Original vesting and reserve custody](grow-vesting.md) — 12 exports
- [Original Onyx presale governance and custody](grow-presale.md) — 18 exports

## Original rewards and conversion

- [Original seasonal rewards](grow-rewards.md) — 6 exports
- [Original Merkle-sum reward claims](grow-reward-proof.md) — 3 exports
- [Original premium entitlements and vault accounting](grow-premium.md) — 9 exports
- [Historical vault-funded conversion](grow-legacy-conversion.md) — 5 exports
- [Sponsor-funded Coin to GROW settlement](grow-funded-conversion.md) — 5 exports
- [World Coin debit and legacy cosmetics](world-conversion.md) — 5 exports

## Shared economics, needs and daily ledger

- [NPC budgets and reference economics](npc-economy.md) — 7 exports (complete source module)
- [Profession earnings](profession-earnings.md) — 1 exports (complete source module)
- [Fixed pack catalog and preview](pack-catalog.md) — 3 exports (complete source module)
- [Deferred normal daily reward ledger](daily-reward-ledger.md) — 4 exports (complete source module)
- [Character needs and recovery](character-needs.md) — 3 exports (complete source module)
- [Estate and land care foundation](estate-foundation.md) — 6 exports (complete source module)

## Shared World actions

- [Animal portfolio and legacy batch operations](asset-actions.md) — 6 exports (selected exports)
- [Primary profession, base production and NPC trade](profession-base.md) — 12 exports (complete source module)
- [Farm balance, village visits and basic trade](village-base.md) — 7 exports (selected exports)
- [Leisure, seasonal contributions and asset details](social-quests.md) — 5 exports (selected exports)

## World accounting and inventory

- [World accounting and compatibility business actions](world-economy.md) — 20 exports (selected exports)
- [World read facades and legacy installations](world-inventory.md) — 17 exports (selected exports)

## Unified World V016 candidate

- [Staking and deferred bonuses](staking.md) — 13 exports
- [Workspace lamp NFTs](lamps.md) — 11 exports
- [Daily NPC requests](daily-npc.md) — 2 exports

## Separate nine-pool GROW candidate

- [Direct airdrop campaigns](airdrop.md) — 8 exports
- [Investor rounds and vesting](investor.md) — 9 exports
- [Adaptive seasonal emissions](adaptive-emission.md) — 5 exports

Total: 580 source exports. Source coverage is measured by the documentation validator; this index targets every nonlegacy, non-test source export. See [automated validation and release inventories](../api-release-reference.md#automated-documentation-checks). Native tests, assembled ABI inventories and live availability must be checked independently. [Back to Gno documentation](../README.md).
