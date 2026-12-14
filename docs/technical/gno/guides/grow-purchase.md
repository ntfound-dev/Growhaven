# Settle a GROW commodity purchase

This tutorial demonstrates the existing V013 split World/Market adapter and original GROW. It is not a recommendation to trade, a live availability check, or a V016 signing route. Use the verified application environment and disposable testnet accounts. All economic actions require separate explicit manual confirmation.

## Obtain a quote

```js
import { createRpc, MARKET_V013_REALM } from "./chain/gno-rpc.mjs";
import {
  parseMarketString, validateMarketQuote, marketPayment
} from "./chain/market-v01-contract.mjs";
import { createMarketV013Adapter } from "./chain/market-v01-adapter.mjs";

const rpc = createRpc();
const market = createMarketV013Adapter({ rpc });
let scope;

export async function connectOnClick() {
  scope = await market.connect();
  return market.recovery(scope);
}

export async function quoteCommodity(id) {
  if (!Number.isSafeInteger(id) || id < 1 || id > 1000000000) {
    throw Error("Invalid listing ID");
  }
  await rpc.status();
  const raw = await rpc.queryRealm(MARKET_V013_REALM, "Listing", id);
  const p = parseMarketString(raw).split("|");
  if (p.length !== 8 || p[0] !== "v1" || p[1] !== String(id) ||
      p[2] !== "OPEN") throw Error("Listing unavailable");
  const command = validateMarketQuote({
    action: "BuyCommodity",
    args: [p[1], p[3], p[4], p[5], p[6], p[7]]
  }, raw, Math.floor(Date.now() / 1000), MARKET_V013_REALM);
  const amount = marketPayment(command, MARKET_V013_REALM);
  return { command, atomicGrow: amount.toString() };
}
```

Show seller, item, quantity, total atomic price (formatted with six decimals), deadline and the original token identity. Listing does not reserve stock; the adapter performs fresh quote and World preflight again before signing. Browser clock is a preliminary expiry check, not chain authority.

## Approve and settle separately

```js
export async function approveOnClick(command, confirmed) {
  if (!scope || confirmed !== true) throw Error("Review exact allowance");
  return market.approve(scope, command, true);
}

export async function checkOnClick() {
  if (!scope) throw Error("Connect first");
  const record = market.recovery(scope);
  if (!record) return { status: "none" };
  if (record.state !== "hash") return { status: "unresolved" };
  return market.receipt(scope, record.hash);
}

export async function buyOnClick(command, confirmed) {
  if (!scope || confirmed !== true) throw Error("Review purchase");
  return market.submit(scope, command, true);
}

export async function revokeOnClick(confirmed) {
  if (!scope || confirmed !== true) throw Error("Review allowance reset");
  return market.revoke(scope, true);
}
```

1. Read market.funds(scope), compare balance and allowance to the exact reviewed amount. If allowance is nonzero and different, use an independently reviewed revoke action and confirm its receipt before another approval. An already exact allowance does not require a new approval.
2. If allowance is zero, approve exact amount, then confirm the original receipt and re-read funds and quote.
3. Only then enable the separate Buy button. The adapter verifies actor, chain, account, fresh quote and exact allowance. It uses Adena manual signing, not gameplay auto-sign.
4. Confirm the original purchase receipt. Reconcile listing status, GROW balances, allowance and commodity stock. A failed refresh does not mean the purchase failed. A failed purchase can leave the separately committed approval intact; inspect it and offer manual revocation.
5. Missing callback or unresolved journal: stop and inspect original wallet/chain history. Do not submit again or clear the journal automatically.

Never use the seller address as allowance spender. The V013 adapter verifies the configured Market actor. NFT offers and service offers use different exact quote schemas; see [NFT market](../api/grow-nft-market.md), [services](../api/grow-services.md), and [custom orders](../api/grow-orders.md).

## Candidate boundary

V016 merges World and Market, but its production readiness constant is null. Do not pass a forged readiness object, change an enabled flag, or reuse the split adapter for the unified realm. Candidate paid pack and conversion policy remain closed. The original token is retained; the nine-pool candidate is not a second authorized GROW.

Sources: [market adapter](../../../../app/chain/market-v01-adapter.mjs), [command/quote validator](../../../../app/chain/market-v01-contract.mjs), [World preflight](../../../../app/chain/grow-market-preflight-v013.mjs), [unified readiness](../../../../app/chain/unified-release.mjs), [commodity API](../api/grow-commodity.md).

Source baseline: [commit f753d31](https://github.com/ntfound-dev/Growhaven/tree/f753d31d32811651d0c48fc33b1f5dc94d62afa5).
