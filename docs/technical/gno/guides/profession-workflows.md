# Run a profession workflow

Use the [World wallet integration](../integration.md#build-and-submit-a-gameplay-transaction) for explicit user actions and scoped receipts. The examples below use V013 only. They are action examples, not a scripted sequence that signs automatically or bypasses ownership, starter, job, storage or network guards.

## One explicit command at a time

```js
import { createWorldWallet } from "./chain/world-wallet.mjs";
import { WORLD_V013_REALM } from "./chain/gno-rpc.mjs";

const world = createWorldWallet({ realm: WORLD_V013_REALM });
let scope;

export async function connectOnClick() {
  scope = await world.connect();
  return world.recovery(scope);
}

export async function submitReviewedAction(command, confirmed) {
  if (confirmed !== true || !scope) throw Error("Review action first");
  if (world.recovery(scope)) throw Error("Resolve original request");
  // Refresh authoritative profile before enabling a specific UI action.
  const profile = await world.profile(scope);
  if (!profile.snapshot.claimed) throw Error("Claimed farm required");
  return world.submit(scope, command);
}

export async function checkOnClick() {
  if (!scope) throw Error("Connect first");
  const record = world.recovery(scope);
  if (!record) return { status: "none" };
  if (record.state !== "hash") return { status: "unresolved" };
  const receipt = await world.receipt(scope, record.hash);
  if (receipt.status === "pending") return receipt;
  try {
    const profile = await world.profile(scope);
    if (profile.height < receipt.height) return { receipt, refreshPending: true };
    return { receipt, profile };
  } catch {
    return { receipt, refreshPending: true };
  }
}
```

The caller must show a specific action and its current requirements before invoking submitReviewedAction from a user click. The adapter validates command shape and scope; the contract is final authority. No optimistic stock changes. For unresolved request recovery, follow the [original-request procedure](../integration.md#receipt-lifecycle-and-recovery). Do not clear the journal automatically.

## Production actions

| Role | Start (example command) | Settle after network readiness |
|---|---|---|
| Farmer | PlantLandCrop, args [0, "wheat"] | Harvest, args [0] |
| Rancher | FeedLivestock, args [animalId, "corn"] | CollectHen or CollectCow, args [animalId] |
| Apiary | FeedBeeColony, args [colonyId] | CollectHoney then CollectBeeswax, each with [colonyId] |
| Chef | StartRecipe, args [0, "breakfast"] | FinishMeal, args [0] |
| Craftsman | StartCraft, args [0, "plank"] | FinishCraft, args [0] |
| Craftsman NFT fence | StartCraft, args [0, "fence"] | FinishFenceNFT, args [0] |

Each row describes separate signed actions, not a multi-action transaction. For Rancher use actual owned IDs and care state, with water, feed and manure constraints. For Farmer check unlocked title/plot and seeds. Chef/Craftsman use an idle slot and actual ingredients. A local timer is presentation only; chain readiness and free capacity determine settlement. For typed tool outputs use FinishFarmTool, not FinishCraft.

For example, the Chef start button can submit:

```js
export function startBreakfastOnClick(confirmed) {
  return submitReviewedAction({
    action: "StartRecipe", args: [0, "breakfast"]
  }, confirmed);
}
```

Do not automatically call FinishMeal from a countdown callback. Re-read the job, display actual output and confirm the next action. A successful start consumes inputs but does not credit a finished item.

## Profession and visitor boundaries

A Chef visitor uses a reviewed BuyCafeMeal or DineAtCafe quote; the owner manages menu and NPC tickets. An NFT fence installer is the actual Farmer owner, not the Craftsman who minted it. Equipment selection and transfer have independent guards. Read the role and ownership from the chain, not a workspace URL.

Manual signing is the example policy; delegated gameplay sessions must use the existing [auto-sign controls](../wallet-autosign.md). No grant creation, key persistence or sensitive purchase signing is implemented here.

Sources: [World wallet](../../../../app/chain/world-wallet.mjs), [World command builder](../../../../app/chain/world-contract.mjs), [Farmer builder](../../../../app/chain/farmer-v01-contract.mjs), [Rancher builder](../../../../app/chain/rancher-v01-contract.mjs), [Chef builder](../../../../app/chain/chef-v01-contract.mjs), [Craftsman builder](../../../../app/chain/craftsman-v01-contract.mjs). Refer to [Farmer](../api/farmer.md), [livestock](../api/livestock-care.md), [apiary](../api/apiary.md), [Chef jobs](../api/chef-jobs.md), [Craftsman jobs](../api/craft-jobs.md) and [fence NFTs](../api/fence.md).

Source baseline: [commit f753d31](https://github.com/ntfound-dev/Growhaven/tree/f753d31d32811651d0c48fc33b1f5dc94d62afa5).
