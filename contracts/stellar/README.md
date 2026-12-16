# Growhaven — Stellar contracts

Soroban candidate implementation of the Growhaven game economy. Gno is maintained separately and its Onyx deployment is not changed by this workspace.

## Layout

- `grow/`: OpenZeppelin SEP-41 TGROW, six decimals, 100 million initial issuance; nine allocation caps, vested grants, investor rounds and airdrop campaigns.
- `world/`: OpenZeppelin SEP-50 asset ownership plus four professions, production and internal Coin ledger, marketplace, NFT transfers, Cafe, Workshop, referrals, ranking, quests, staking and gated TGROW settlement.

## Build and verify

```sh
cargo test --manifest-path contracts/stellar/Cargo.toml --workspace
cd contracts/stellar
stellar contract build --locked
```

CI resolves the compatible dependency lock before testing and building. A committed reproducible lockfile, resource simulations and testnet deployment are still required. Last verified baseline: commit 98a1cd2, Stellar run 49715770488, 34 native tests passed (5 GROW, 29 World), 42,057-byte GROW WASM and 188,301-byte World WASM. This audit batch adds tests; its CI is not yet verified.

## Constructor and release gates

GROW requires distinct authorized controller and registrar, and future launch timestamp. World requires `StakeConfig` and `ReviewConfig`. Use Disabled modes for basic gameplay; Token enables constructor-bound staking; TestSettlement enables voluntary funded conversion; TestCommerce adds fixed authorized treasury and test checkout. ReviewConfig::Reviewer requires the reviewer authorization. The test labels do not cryptographically restrict the network; deployment tooling must enforce testnet. No mainnet deployment or external audit has been completed.

## State and economic rules

Character and primary profession permanent; starter title locked. Coin issuance, spending and escrow tracked independently. NFT transfers move productive state and reserve listed capacity. TGROW has no subsequent mint entrypoint; holder burns may reduce circulating supply. Conversion uses a separate voluntary fund, never stake principal; 100 atomic TGROW per Coin and no monthly player quota. Grant releases respect pool caps; investor digest is a reference, not independent payment proof. Nine ranking categories include signed operating cash flow, not inventory-cost profit. Daily reward allocation uses admission ordinal rather than Gno address-ranked AVL; tie order uses character ID.

See [audit baseline](AUDIT.md) for remaining gates. These are candidate contracts, not audited production contracts.
