# GROW — primary gameplay currency

Status: direction approved by owner on 2026-12-03; token contract and monetary policy not yet approved or implemented.

## Scope

GROW replaces internal Coin as the sole spendable economy currency in the new canonical testnet World. It is not a second reward currency or a promise of redemption. GNOT remains native network gas. Productive animal NFTs remain GRC721. Historical deployed realms and local browser saves remain isolated; no automatic conversion of historical Coin to transferable GROW.

## Integration requirements

- Use canonical GRC20 compatibility for a fungible on-chain token, after verifying the pinned library and its public Onyx availability. No arbitrary public mint/burn authority or exported private ledger/teller.
- One authoritative spendable balance. Do not retain a second independently mintable farm Coin balance. Escrow is reserved GROW, backed by real ledger custody; refund and settlement must transfer the same units exactly once.
- All purchases, NPC sales, quests, land/facility upgrades, maintenance, player orders, productive NFT sales and cash-flow reads use GROW. Barter remains item-for-item. Preserve existing numerical gameplay prices as provisional whole-GROW units, not a valuation or supply commitment.
- The GRC721 collection and GRC20 token must have unambiguous identities and compatible independent API surfaces (separate realm is the preferred candidate). Verify immediate-caller authentication and cross-realm rollback before committing to architecture.
- Supply policy must be selected before issuing transferable tokens. A fixed-cap treasury-funded testnet economy is the preferred candidate; do not mechanically expose the existing unlimited lifetime NPC issuance and claim grants as a transferable token. Maximum supply, initial treasury, emission/reward limits, precision and transfers need an explicit decision. No public sale, exchange listing, bridge, cash redemption or price promise.
- Preserve free recovery and basic gameplay if reward treasury is exhausted; paid operation failures must not consume stock or escrow.

## Release gates

1. Implement and test token authority and conservation, including arbitrary recipient transfers, allowance if supported, no duplicate balance and rejection of unauthorized mint.
2. Refactor all economy mutation paths and validate escrow/cash flow/treasury invariants. Test cross-realm failure rollback and concurrent competing players.
3. Measure revised gas and storage, verify exact canonical dependencies, simulate the new deployment artifacts. Old Coin-only simulation is not approval.
4. Owner initiates testnet deployment after green CI and successful simulation. Verify committed receipts, activation and exact public source before enabling the frontend.
5. No automatic migration of the historical World or local save.

Reference: [Gno security guide](https://docs.gno.land/resources/gno-security-guide/) and [Effective Gno](https://docs.gno.land/resources/effective-gno/). Library compatibility and actual Onyx deployment are separate verification tasks.
