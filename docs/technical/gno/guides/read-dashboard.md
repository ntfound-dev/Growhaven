# Read a player dashboard

This tutorial uses the configured V013 read route and original GROW. It requires a validated public wallet address, but no wallet signature. Never infer balances from cached data after an RPC failure. See [transport and wire formats](../integration.md).

## Read a farm and original GROW balance

```js
import {
  createRpc, WORLD_V013_REALM, GROW_REALM, validAddress
} from "./chain/gno-rpc.mjs";
import { parseGrowAmount, GROW_MAX, GROW_UNIT } from "./chain/grow-contract.mjs";

const rpc = createRpc();

export async function readPlayer(owner) {
  if (!validAddress(owner)) throw Error("Invalid owner");
  const network = await rpc.status();
  const [farm, rawBalance] = await Promise.all([
    rpc.readFarm(WORLD_V013_REALM, owner),
    rpc.queryRealm(GROW_REALM, "BalanceOf", owner)
  ]);
  const balance = parseGrowAmount(rawBalance, GROW_MAX);
  return {
    observedHeight: network.height,
    farm,
    growAtomic: balance.toString(),
    growDisplay: (balance / GROW_UNIT).toString() + "." +
      (balance % GROW_UNIT).toString().padStart(6, "0")
  };
}
```

The height is an observed status height, not proof that both reads were pinned to one block. The farm snapshot is a legacy wire shape; do not use its fixed plot rows as effective farmland capacity. Use LandCropState and starter title reads for the actual land model. Valid unclaimed farm state and failed RPC are different results. GROW atomic strings must not be treated as Coin or ugnot.

## Read a leaderboard

```js
import { parseRankedLeaderboard } from "./chain/ranking-v013.mjs";

export async function readWealth() {
  await rpc.status();
  const raw = await rpc.queryRealm(WORLD_V013_REALM, "RankedLeaderboard", "Wealth");
  return parseRankedLeaderboard(raw, "Wealth");
}
```

The parser checks ordering, duplicates, identity fields and period. Points remain decimal strings; Weekly Earnings can be negative. Wealth includes locked Coin and excludes GROW and NFT valuation. A top-ten list is not a complete rank inventory; use RankedPlayer for the exact player position. See [ranking API](../api/ranking.md).

## Read referral pages without global scans

```js
import { readReferral, readReferralRewards } from "./chain/referral-v013.mjs";

export async function referralPage(owner, cursor = 0) {
  await rpc.status();
  const page = await readReferral(owner, { rpc, cursor, realm: WORLD_V013_REALM });
  const rewards = await readReferralRewards(owner, rpc, WORLD_V013_REALM);
  return { ...page, rewards };
}
```

Call with cursor 0 initially, then use the returned next value only when nonzero. Keep one bounded page per user request; stop at zero. Registrations and valid rewarded referrals are distinct. These browser reads do not pin a height and statuses can change between pages. Restart on inconsistent data; do not treat the result as an immutable export. See [referral API](../api/referral.md) and [qualification](../api/referral-rewards.md).

## Failure handling

Keep prior display state tagged stale if a read throws. Disable writes that depend on the missing state. Reject unknown schema versions, wrong chain and malformed typed responses. Retry reads with the existing RPC recovery policy; never retry a write because a read failed.

Sources: [RPC adapter](../../../../app/chain/gno-rpc.mjs), [GROW parser](../../../../app/chain/grow-contract.mjs), [ranking parser](../../../../app/chain/ranking-v013.mjs), [referral reader](../../../../app/chain/referral-v013.mjs).

Source baseline: [commit f753d31](https://github.com/ntfound-dev/Growhaven/tree/f753d31d32811651d0c48fc33b1f5dc94d62afa5).
