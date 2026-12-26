# Stellar Testnet release status

## Current release — Growhaven V0.1.6 (December 26, 2026)

Fresh Protocol 30 world. Previous Testnet characters, Coin, NFTs and journals are not migrated. Gno V0.1.3 production routing is unchanged. No mainnet.

This deployment enables Testnet GROW settlement (`StakeConfig::TokenTreasury`), a reviewer for Referral qualification, and public Auto-sign for provisioned Smart Accounts. Conversion, cosmetic packs, productive packs, profession change, second business and legacy paths stay closed.

| Module | Current Testnet contract | WASM (bytes) |
|---|---|---:|
| world | [CDC2YBMRZXTPPHF4MAVF6FAVXFPGBIJLG23Z3VKOGY6AIXMNUA46JJA6](https://stellar.expert/explorer/testnet/contract/CDC2YBMRZXTPPHF4MAVF6FAVXFPGBIJLG23Z3VKOGY6AIXMNUA46JJA6) | 130849 |
| rules | [CCSMSHHVTQIL64O3ENLVUZPBBCJHJWKJEC2CZF3O4INI3QEJKZS4RYZR](https://stellar.expert/explorer/testnet/contract/CCSMSHHVTQIL64O3ENLVUZPBBCJHJWKJEC2CZF3O4INI3QEJKZS4RYZR) | 31345 |
| ranking | [CC4SV32K3CJQVMP6NEUT5ISSEVLQIC4JGDHJME45EI5OVIFAWBRJMZIN](https://stellar.expert/explorer/testnet/contract/CC4SV32K3CJQVMP6NEUT5ISSEVLQIC4JGDHJME45EI5OVIFAWBRJMZIN) | 9230 |
| settlement | [CBLPL7VGIGLRTIF2DJBNEXMFBI5VGC5VUSZK6RRSY265BUS6F47DARSM](https://stellar.expert/explorer/testnet/contract/CBLPL7VGIGLRTIF2DJBNEXMFBI5VGC5VUSZK6RRSY265BUS6F47DARSM) | 14614 |
| commerce | [CC5F73JNPWEQUD64XF24J5PLN5PKEPMPBXOOP7BRBJ7PQVMNL6333BVF](https://stellar.expert/explorer/testnet/contract/CC5F73JNPWEQUD64XF24J5PLN5PKEPMPBXOOP7BRBJ7PQVMNL6333BVF) | 69581 |
| TGROW | [CBVOES6WGLAESPZU3LISCI2PO7U5PWEBNPZBFGPVVNYIKSYY5ZTQLKFM](https://stellar.expert/explorer/testnet/contract/CBVOES6WGLAESPZU3LISCI2PO7U5PWEBNPZBFGPVVNYIKSYY5ZTQLKFM) | 37375 |
| session policy | [CDSCRMGOAIXJXYFUXQ4E5LXKXAPXEFTJECKL4KNCXHRGHZYBGHJRPX6B](https://stellar.expert/explorer/testnet/contract/CDSCRMGOAIXJXYFUXQ4E5LXKXAPXEFTJECKL4KNCXHRGHZYBGHJRPX6B) | 13223 |
| session verifier | [CDADWF46NFV5SRKR4IDZ7FXXD3UFFSJOOTEV53GSLRW3UZZEGGATSZDH](https://stellar.expert/explorer/testnet/contract/CDADWF46NFV5SRKR4IDZ7FXXD3UFFSJOOTEV53GSLRW3UZZEGGATSZDH) | 1156 |

World remains 223 bytes under the 131072-byte cap. Session account WASM hash `119081bd374e84d8ee378390dd6b682a6587b8f1b8fa980d5b64093edbf41f76` is uploaded for owner-authorized enrollment.

## GROW Testnet treasury

- Token: TGROW, 6 decimals, constructor [receipt](https://stellar.expert/explorer/testnet/tx/83dd0cc5c7b4bb6f82fc1a56506e9adcee2c102febd37a6e7b43b867248b2f8b), ledger 6453691.
- Treasury: `GCUKOHOMXAK4UJYRWZ6JDNIPJN2SL4R6SLHCD7NFHWUTRR7Y464CFBHB` holds 100,000 TGROW after the public_presale claim.
- Faucet: `GBS4JHTWSIQMRIHVIY6UF6KDHBGELF5GRBRAUFVIXN5YFLXAF47GNYYH` holds 400,000 TGROW for Testnet testers.
- Settlement conversion stays `false`. Cafe GROW, repair GROW, commodity listing, order escrow and staking use the bound token and treasury.
- Public faucet helper: `python3 tools/release/stellar/grow_faucet_testnet.py --manifest evidence/stellar/v016-testnet-manifest.json --to <G or C address> --amount 1000`

## Auto-sign and Referral

- Auto-sign durations remain 20/30/60 minutes, max 60 recovery operations, Rest/Sleep/Drink only.
- Replay, expiry, used-key and revocation checks remain on the Smart Account and policy.
- Classic G characters keep manual wallet approval. Auto-sign requires a Smart Account owned by the connected G wallet.
- Referral registration is public. Qualification and cosmetics require the configured reviewer `GCYGO2BVUWN7GUUG7GRLKLJ5CLDC3SQVNCHEU6DJH47ABUKCDVZSFO5Y`.
- Craftsman daily rotation requests only `parts` or `furniture`, never `fence`.

## Verification on this run

| Check | Result |
|---|---|
| `cargo test --locked --manifest-path contracts/stellar/Cargo.toml --workspace` | World 54 passed, 1 ignored; GROW 6; Ranking 2 |
| Session workspace native tests | 7 passed |
| Optimized WASM sizes | All artifacts ≤ 131072 |
| `node contracts/stellar/tools/command_routes.test.mjs` | 106 unique routes |
| Action catalog | 103 enabled commands; convert/packs remain disabled |
| `npm run test:contracts` | 27/27 |
| Session panel, owner, signer, grant reader, recovery, player-funded | Passed |
| Live Testnet readback | Hashes, reciprocal bindings, treasury, reviewer, conversion false |

Public manifest: [evidence/stellar/v016-testnet-manifest.json](../../../evidence/stellar/v016-testnet-manifest.json).

## Closed features

`convert_coin`, `buy_cosmetic_pack`, `buy_productive_pack`, profession change, second business, and legacy conversion/cafe paths remain closed. No mainnet, bridge, or Gno V0.1.3 route change.

## Previous Protocol 30 world

The December 21 Disabled-settlement world (`CATC74L36BCGYLDN3RKKD4RKAMTWMDGXU2WS2LMY2J5MDFJE62Z55PA7`) remains on Testnet as historical evidence. The public client now targets the V0.1.6 world above.
