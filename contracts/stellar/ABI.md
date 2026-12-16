# Stellar ABI routing — first slim experiment

Baseline CI #40: World 149,360 bytes, 29,115-byte spec. This pre-deployment ABI change removes 19 duplicate World exports. It does not remove game operations or relax any authorization. Route using `packages/wallet/stellar/routes.mjs`; transport/signing integration is still pending. Existing Gno adapter untouched.

| Old World method | Contract | Method |
|---|---|---|
| npc_quote | rules | quote |
| starter_terms | rules | starter |
| recipe_terms | rules | recipe |
| equipment_recipe | rules | equipment |
| cafe_price_cap | rules | cafe_cap |
| cosmetic_slot | rules | cosmetic_slot |
| cosmetic_pack | rules | cosmetic_pack |
| order | commerce | order |
| barter | commerce | barter |
| leaderboard | ranking | page |
| finalize_rank | ranking | finalize |
| rank_wins | ranking | wins |
| stake_position | settlement | position |
| stake_custody | settlement | custody |
| conversion_state | settlement | state |
| conversion_enabled | settlement | conversion_enabled |
| pack_treasury | settlement | treasury |
| fund_conversion | settlement | fund |
| unstake_grow | settlement | unstake |

Rules cosmetic_pack returns (mask,price,items); adapter normalizes to old {price,items}. Other listed arguments and return structures stay semantically compatible. fund and unstake require owner auth directly in Settlement. Approve GROW with Settlement as spender. Rank position, conversion quote, productive pack availability and all game-ledger mutations stay in World. This route map is not a transport, deployed addresses, or frontend integration.

Tests now call module clients directly; retain positive, negative and rollback checks. Add native XDR size sample for blank/starter Player per profession (not full ledger entry or max-state proof). No size result until CI. Do not strip metadata, change network gate or touch Gno.

## Rules v3 engine / policy routing
Additional direct Rules methods: initial_coin, npc_remaining, fertilizer_limit, emergency_food, stake_policy, stake_eligible, weather. The new pure production plan methods are internal calculation interfaces, not gameplay transactions. World still exclusively authenticates and applies game effects. No new contract address category; World constructor requires immutable Rules v3.
