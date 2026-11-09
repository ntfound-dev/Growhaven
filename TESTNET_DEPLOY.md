# Testnet deployment & Reactive Omni callback verification

**Not deployed yet.** This guide intentionally requires a developer-controlled wallet and funded testnet accounts. Never send seed phrases or private keys in ChatGPT.

Reference sources (verify any address before deployment):
- Reactive Omni source: https://dev.reactive.network/reactive-contracts
- Reactive callback/source chain list: https://dev.reactive.network/origins-and-destinations
- Reactive library: https://dev.reactive.network/reactive-library
- Reactive Omni migration announcement: https://blog.reactive.network/lasna-testnet-completes-migration-to-omni-fork/
- Base Sepolia: https://docs.base.org/base-chain/api-reference/ethereum-json-rpc-api/eth_chainId

## 1. Toolchain (WSL / Linux recommended)

Install [Foundry](https://getfoundry.sh/), run `foundryup`, then:

```bash
cd growhaven-v0.1
forge install Reactive-Network/reactive-lib-omni --no-commit
forge build
forge test -vv
```

`GrowhavenAutoSeller` imports the current **Omni** Reactive library and Solidity `0.8.29`; do not use legacy RVM two-deploy examples.

## 2. Fund a Base Sepolia EVM wallet

Use a wallet dedicated to testnets. Import it into the local Foundry encrypted keystore, *on your own device*, rather than pasting private keys into chat:

```bash
cast wallet import growhaven-testnet --interactive
```

Get Base Sepolia test ETH from a legitimate faucet. Ensure RPC is set. Base Sepolia EVM chain ID is **84532**.

```bash
export BASE_RPC=https://sepolia.base.org
export LASNA_RPC=https://lasna-rpc.rnk.dev/
export BASE_PROXY=0xa6eA49Ed671B8a4dfCDd34E36b7a75Ac79B8A5a6
```

**Important:** `BASE_PROXY` must match the current official Reactive Omni callback proxy for Base Sepolia. Reconfirm it before production-like testing.

## 3. Deploy GrowhavenGame on Base Sepolia

```bash
forge create contracts/GrowhavenGame.sol:GrowhavenGame \
  --rpc-url "$BASE_RPC" \
  --account growhaven-testnet \
  --broadcast \
  --constructor-args "$BASE_PROXY"
```

Copy the output **Deployed to** address into a local `GAME_ADDRESS` shell variable:

```bash
export GAME_ADDRESS=0x... # paste your actual deployed address here
```

It is important to **not invent addresses** or mark any contract live until explorer verification.

## 4. Deploy Reactive Omni Auto-Sell on Lasna

Reactive Lasna chain ID is **5318007**. A different testnet balance in the native REACT-family token is required to pay Reactive gas/callbacks. Fund the contract appropriately using the official faucet/process.

```bash
forge create contracts/Reactive/GrowhavenAutoSeller.sol:GrowhavenAutoSeller \
  --rpc-url "$LASNA_RPC" \
  --account growhaven-testnet \
  --broadcast \
  --constructor-args 84532 "$GAME_ADDRESS" 84532
```

The Reactive contract subscribes to `AutoSellRequested(uint256,address,uint8,uint256)` on Base Sepolia. On every matching event it requests `onAutoSell(address,uint256)` as a callback to the Base game contract.

The callback proxy injects the original Reactive sender into the reserved first `address` argument. You MUST establish the correct verified sender identity from the current Omni callback documentation and observed test transactions. Set it explicitly; **do not blindly set it to a contract address guessed from your config**:

```bash
# Before this command, verify the actual authorized sender value!
export REACTIVE_CALLBACK_SENDER=0x...   # verified callback sender from Reactive
cast send "$GAME_ADDRESS" \
  'setReactiveSender(address)' "$REACTIVE_CALLBACK_SENDER" \
  --rpc-url "$BASE_RPC" --account growhaven-testnet
```

Security note: contract callbacks are rejected unless BOTH `msg.sender` is the configured official `callbackProxy` and the injected sender is the configured `authorizedReactiveSender` and the pending sale nonce is valid. Do not weaken these checks to make a failed demo pass.

## 5. Verify an actual on-chain event → callback loop

1. Open the Growhaven game in an EVM wallet browser, Settings, configure `GAME_ADDRESS`.
2. Connect Base Sepolia, **Claim Farm**, buy/water/harvest for on-chain state changes.
3. Enable Auto-Sell for wheat via the Workshop and plant a wheat seed.
4. Wait for the maturity timestamp and harvest. Confirm a Base Sepolia transaction with both `Harvested` and `AutoSellRequested` events.
5. Check Lasna explorer for the Reactive contract's event processing and callback request.
6. Check the destination Base Sepolia transaction / receipt with `AutoSold` emitted and Coin balance updated. Test replay and unauthorized callback rejection.
7. If the callback fails, inspect Reactive contract funding, subscription activation, callback proxy and authorized sender identity. Do not assume a UI screenshot proves success.

Submission must contain **actual deployed addresses and transaction hashes** for the origin event, Reactive handling and destination callback. No such hashes exist in this starter package.

## Mainnet & security gate

Do not go live until the smart contracts are compiled/tested, security-reviewed, wallet onboarding and fees are usable, and NFT metadata is pinned. A sustainable P2E economy needs non-inflationary sinks, reserve accounting, anti-bot rules, abuse controls and jurisdictional/legal review. GROW issuance and any GROW→DXJ redemption are **out of scope** for v0.1.
