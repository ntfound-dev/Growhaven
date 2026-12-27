# Player guide: life, work and trade in Growhaven

Growhaven is a village where four professions depend on one another. You can build a business, make friends, trade goods and improve your estate without buying GROW to get started.

[Play Growhaven](https://growhaven-pi.vercel.app/) · [Professions](professions.md) · [NFTs](nft.md)

**Version note:** the public game currently uses V0.1.3. The new rules below describe the tested V0.1.5.5 candidate, which is not yet deployed or connected to playable production screens. Existing players should not assume their progress will automatically move to the new realm.

## Your first day

Connect Adena on Onyx testnet, create your character and select your profession. In the new candidate, your profession is permanent after selection and you receive a free starter once. You may visit other businesses and trade with them, but cannot open a second profession. Paid packs are optional upgrades, not an entry fee.

| Profession | Your starting business | What you can sell |
| --- | --- | --- |
| Farmer | One active plot, seeds and farming supplies | Wheat, vegetables, feed crops, fiber |
| Rancher | One hen and one cow, feed and care supplies | Eggs, milk, honey, wax and other ranch goods |
| Chef | Three kitchen slots and ingredients | Food, drinks and Café service |
| Craftsman | Three workshop slots and materials | Tools, parts, furniture and repair services |

The reference free starter includes 20 Coin. Exact starter contents are shown by the game when the new release is available. Grow at your own pace; you do not need to buy every upgrade.

### What comes with the free starter?

| Profession | Equipment | Starting materials |
| --- | --- | --- |
| Farmer | Hoe, watering can, sickle | 6 wheat seeds, 3 corn seeds, 3 tomato seeds, 3 fertilizer |
| Rancher | Milk bucket, egg basket | 4 poultry feed, 4 cattle feed, 8 water, 2 animal medicine |
| Chef | Chef knife, cooking pot, oven | 6 wheat, 4 eggs, 4 milk, 4 vegetables, 4 water |
| Craftsman | Hammer, saw, anvil | 8 wood, 4 stone, 4 iron ore, 2 cloth, 2 parts |

These materials are the profession starter grant, in addition to the eligible base onboarding. You do not receive another 20 Coin for claiming the profession pack. You also get the profession's base property, and Ranchers get a hen and a cow. Starting tools have ten charges or their lower tool limit.

Optional GROW packs include Village Style (5 GROW), Adventurer (15), Founder (30), and Basic (15), Plus (35) and Pro (60) for each profession. Cosmetic packs change appearance; productive packs include equipment or additional capacity and supplies. Check your eligibility and the exact contents before buying; paid packs are not required to begin.

### Auto-sign

Every action in Growhaven is saved on-chain. Approving every click in your wallet can feel slow, so you can turn on **Auto-sign** for 20, 30, or 60 minutes. Choose how long the session should last and how many actions it may cover, then confirm to enable it. You can end the session whenever you want.

On this Testnet screen, Auto-sign currently covers Rest, Sleep and Drink. Other actions still ask you to approve in your wallet.

![Auto-sign session modal](assets/autosign-session.webp)

*The Auto-sign window: pick a session length (20, 30, or 60 minutes), set the action limit, read the short safety note, and confirm to enable. This screenshot shows 20 minutes and an action limit of 60. The note on the window says only Rest, Sleep and Drink can use Auto-sign.*

## Working together

A Farmer can sell wheat to a Chef, a Rancher supplies eggs and milk, and a Chef prepares meals for the whole village. A Craftsman makes parts and equipment that help businesses keep working. Ranchers can also supply manure for fertilizer, and Farmers can supply fiber for workshop materials. Cooperation makes your profession useful, not just profitable.

- Farmer: prepare a plot, plant seed, water and care for the crop, collect when ready and sell or store it.
- Rancher: feed, water, clean and care for animals, then collect products. Bees need their own colony and hive arrangements.
- Chef: gather ingredients, start a recipe in a free kitchen slot, collect food and set up a Café offer or sell to another player.
- Craftsman: gather wood, buy or trade for other materials, process inputs, craft goods and offer eligible tool repairs.

Watch your energy, hunger, thirst and happiness. Working uses these needs. Rest and water help recovery; emergency food can help when very hungry but does not replace a normal meal. Equipment wears out and animals and crops need care. Reserve some Coin for your next production cycle instead of spending everything on upgrades.


### Farming in practice: plant, water and harvest

These screenshots follow one wheat cycle on FARMLAND NFT #7, from planting a seed to collecting the harvest.

**Step 1 — Plant.** Plant a seed on an empty plot and confirm the transaction.

![Confirm action dialog for planting wheat, showing the estimated network fee before the wallet approval](assets/farming-step-1-plant.webp)

*Step 1: Plant a seed on an empty plot and confirm the transaction.*

**Step 2 — Growing.** The crop starts growing: green sprouts appear with the growth timer, alongside the separate **Water** and **Fertilize** care buttons.

![FARMLAND NFT #7 with green sprouts, the Field 1 Wheat growth timer, and separate Fertilize and Water buttons](assets/farming-step-2-growing.webp)

*Step 2: The crop starts growing — green sprouts appear with the growth timer, alongside the separate Water and Fertilize care buttons.*

**Step 3 — Watered and ready.** After watering and finishing growth, the plot status becomes **Ready** with the **Harvest** button.

![FARMLAND NFT #7 with mature wheat, the Field 1 status showing Ready, and the Harvest button](assets/farming-step-3-watered-ready.webp)

*Step 3: After watering and finishing growth, the plot status becomes Ready with the Harvest button.*

**Step 4 — Harvest.** Harvest collects the crop into your inventory (Crops counter updates) and frees the plot.

![FARMLAND NFT #7 after harvest, with an empty plot, the Crops counter at 2, and Wheat (11) in the inventory](assets/farming-step-4-harvest.webp)

*Step 4: Harvest collects the crop into your inventory (Crops counter updates) and frees the plot.*

### Rancher in practice

These screenshots show a Rancher homestead: first the Compost station, then the Feed mill.

**Step 1 — Compost.** Open the Compost station to turn collected Hen or Cow manure into Fertilizer.

![Rancher homestead and Compost station](assets/rancher-step-1-homestead-compost.webp)

*Step 1: The Rancher homestead with the Compost station open. Choose Hen Manure or Cow Manure to make Fertilizer. The Cattle barn and Feed mill are in the background.*

**Step 2 — Feed mill.** Open the Feed mill to prepare animal feed from your supplies.

![Rancher Feed mill](assets/rancher-step-2-feedmill.webp)

*Step 2: The Feed mill station is open on the ranch. You can choose Hay, Poultry Feed, or Cattle Feed to prepare animal feed. The Cattle barn is in the background.*

### Craftsman in practice

These screenshots show the Craftsman Workshop: first the three workbench slots, then a Furniture craft in progress.

**Step 1 — Workshop.** Walk into the Craftsman Workshop and open the Workshop office. Three workbench slots are ready.

![Craftsman Workshop office](assets/craftsman-step-1-workshop.webp)

*Step 1: Inside the Craftsman Workshop. The Workshop office shows Slot 1, Slot 2, and Slot 3, all free and ready to use.*

**Step 2 — Crafting.** Start a Furniture craft on a free slot. After you confirm, the slot shows a live timer.

![Craftsman crafting Furniture on Slot 1](assets/craftsman-step-2-crafting.webp)

*Step 2: Furniture is crafting on Slot 1. The Furniture bench shows Slot 1 working, a live timer (Finishes in 38s), and that the bag was updated after confirming. Collect finished goods at Pickup.*

### Chef in practice

Walk into the Culinary Kitchen. Ingredients sit on the Prep Table before cooking. Recipes such as Garden Salad and Sandwich need those ingredients in your bag before you start.

![Chef Culinary Kitchen with prep table](assets/chef-step-1-kitchen-prep.webp)

*Inside the Culinary Kitchen: three cooking pots along the kitchen counter, a prep table with ingredients laid out, and the Pantry, Drinks counter, and Warehouse nearby.*

## Meeting other players

Public Village is the shared square where you can walk around, see other players and talk. Entering Public Village joins the shared village automatically, so nearby players and local chat are ready without a separate join step. These screenshots were taken on Stellar Testnet.

### Public Village (meeting other players & local chat)

When you arrive, open **Menu** and then **Community** if you want to check the shared village. The window shows **Village residents** and **Meet other players in Growhaven**. Under **Village community** you will see **Shared village** and a short status such as **Public Village · 1 other visitors**, which means one other player is in the village with you. You can leave anytime with **Leave shared village** if you want to play solo, then rejoin later.

The note in that window says you join the shared village automatically so you can see other players and use local chat. Presence is anonymous: other players do not see your wallet address from village presence, and positions and messages expire automatically.

Local chat sits in the same Community window. Type a short message in **Say something…**. On Stellar Testnet, click **Verify chat** once and approve the wallet check. After that you can send a message to nearby players. Messages appear as speech bubbles and fade on their own. Do not share private information in chat.

![Public Village Community window showing Shared village, Public Village · 1 other visitors, Leave shared village, and the Say something chat box](assets/village-public-chat.webp)

*Public Village on Stellar Testnet with the Community window open. The status reads Public Village · 1 other visitors, Leave shared village is available, the note explains that you join automatically to see other players and use local chat, and the Say something… chat box is at the bottom of the window.*

### Visiting another player's estate (Visit a player)

If another player has opened their estate to visitors, you can look around in 3D. Open **Navigation**, use **Visit a player**, type their username or wallet in **Player username or wallet**, then click **Find estate**. If visits are allowed, the result shows the player's name and profession. Click **Visit estate in 3D** to walk around their property.

A visit is read-only. You can walk around and look at the property. Your own profession and belongings stay yours. The visit window shows a read-only property snapshot. Use WASD, the arrow keys or the joystick to move, and click **Return to village** when you are done.

To welcome visitors yourself, open your visit permission and choose **Open my estate**. You can close the estate again later.

![Read-only 3D visit to demo_chef_01 · Chef, with Return to village and the Navigation visit result](assets/village-visit-estate.webp)

*Visiting demo_chef_01 · Chef in 3D. The visit window shows Return to village and the line Read-only property snapshot · block 6464447 · WASD / arrows or joystick. Production refreshes periodically. On the right, Navigation has demo_chef_01 in Player username or wallet, Find estate, the result "Visits allowed. Your profession and belongings stay yours.", three empty slots, Café closed, and Visit estate in 3D.*

## Money in Growhaven

| Currency | Use |
| --- | --- |
| Coin | Seeds, materials, food, services, tools and everyday trade |
| GROW | Optional packs, supported NFT and item payments, funded conversion and staking in the candidate |
| GNOT | Blockchain transaction fees |

Coin is game money, not cash or a guaranteed claim on GROW. Testnet assets have no established real-world value.

### Buying and selling

Visit Market Hall or use player requests and barter in the village. A player can offer a price and another player may accept it. Compare the quoted price, quantity and your next input cost. NPCs are a fallback for basic supplies and sales, not unlimited customers.

### Selling at the Village Market

Visit the Market Hall in the Village, open the Sell tab, choose what you harvested, set the quantity, and sell for Coin. Approve in your wallet if the game asks.

**Step 1 — Sell.** Choose harvested Wheat, set the quantity, and click Sell for Coin.

![Village Market sell form](assets/market-step-1-sell-form.webp)

*Step 1: At the Village Market, the Sell tab is open. Wheat quantity is set to 2, the button reads Sell for 12 Coin, and the game asks you to approve in your wallet. Balance is 20 Coin.*

**Step 2 — Sold.** After the sale completes, Coin goes up and the sold goods leave your bag.

![Village Market trade complete](assets/market-step-2-sold.webp)

*Step 2: The sale is complete. Coin rose from 20 to 32, the bag went from 24/48 to 22/48, and the sold Wheat is gone.*

In the new release you can buy up to twelve ordinary NPC supply units per day; a Farmer has four separate paid fertilizer purchases. Farmers can sell up to 28 units and other professions up to 12, subject to a shared 240 Coin gross NPC sales ceiling. Café NPC customers have additional limits. These limits reset at 08:00 WITA. Player-to-player trades do not consume NPC quotas.

Example candidate NPC prices: a wheat unit costs 7 Coin to buy and sells for 6; corn costs 8 and sells for 7; eggs cost 15 and sell for 13; milk costs 18 and sells for 16. A bread sale pays 30 Coin at an eligible NPC, parts pay 10. Player prices can differ. A missing NPC price means you may need to find another player.

### What counts as profit?

Selling a loaf for 24 Coin is not 24 Coin of profit. If two wheat cost 13 Coin, 11 Coin remains before care, equipment wear, food and other costs. A sale also requires a buyer with sufficient funds.

The design aims for comparable net earnings across all four professions. In controlled simulations, carefully chosen prices and trade demand produced a gap below 5%, but actual earnings depend on what you produce, how much you invest, your costs and how many buyers are available. NFT investment is not yet shown to provide equal returns across professions. There is no guaranteed daily income.

## NFTs and upgrades

NFTs represent owned assets, not just pictures. Free starter rights and character identity have transfer restrictions. Cosmetics change appearance; productive upgrades can improve your working capacity or efficiency. Not all NFTs can be sold or transferred.

| Grade | Paid productive property | Eligible animal / crafted tool |
| --- | --- | --- |
| 1 | 1 second faster on its slot | 1 energy restored |
| 2 | 2 seconds faster on its slot | 2 energy restored |
| 3 | 3 seconds faster on its slot | 3 energy restored |

The property bonus applies to the eligible purchased slot, not the whole estate. The animal bonus applies when collecting eligible products; the tool bonus applies to a valid equipped charge. Free starter versions do not receive the extra grade effect. No automatic extra Coin or extra NPC sales allowance is granted. Faster production helps only when you can obtain inputs, work and sell your goods.

Upgrade examples: an extra Farmer plot costs 60 Coin, a Chef kitchen slot or Craftsman workshop slot costs 50 Coin. Rancher investment depends on animal and available capacity. Check the actual quote before buying. Buy equipment because it is useful to your business, not because of a promised return.

## Daily NPC requests

Look for daily requests and complete work for your profession. The candidate may request one of the following goods:

| Profession | Possible request |
| --- | --- |
| Farmer | Wheat, corn or vegetables |
| Rancher | Eggs or milk |
| Chef | Bread, breakfast or soup |
| Craftsman | Parts, fence or furniture |

Produce goods, complete at least two eligible work completions, trade across professions (eligible trade types only), and keep one requested item available. Paid cross-profession repairs also count toward trade evidence. Deliver the item if the NPC has remaining quota. Its sale pays immediately. Your normal daily reward is registered separately, up to 3 Coin subject to the available budget. Claim it after the UTC day ends. A normal daily quest is an alternative, not a second reward on the same day.

You do not lose an unclaimed reward merely because you return later. Fully claimed old days may be marked settled; this is not a personal payment receipt. The new reward screens are still being integrated.

## Leaderboards and inviting friends

Compare your activity in Farmer, Rancher, Chef, Craftsman, Community, Wealth and Weekly Earnings rankings. Referral boards track weekly and all-time valid referrals. A high ranking is not a guaranteed financial reward.

When the referral feature is activated, new players may enter an optional invitation code during registration. The referrer cannot be changed afterward. An invitation is not automatically valid: the invited player needs their starter, production activity, two trade partners and an approved eligibility review. Valid referrals earn non-spendable points and may unlock cosmetic milestones (banner at 10, crest at 25), not guaranteed Coin or GROW. This feature is still subject to release and interface verification.

## GROW staking

Staking is optional. The candidate accepts 10 to 10,000 GROW in one position, with a seven-day minimum lock and a 24-hour warmup. Completing an eligible daily quest can give three additional energy and, if the separate bonus budget has enough funds, one additional Coin. The extra Coin is not guaranteed; it is limited by budget and eligibility. Staking does not mint more GROW, guarantee returns or pay an APY. You cannot withdraw locked principal early under the candidate rules.

Coin conversion is also optional. The candidate conversion quote is 1,000 Coin for 0.1 GROW, subject to a funded pool, wallet and global limits. No available pool means no conversion. Do not buy or stake tokens expecting guaranteed income.

## Wallet safety and ownership

Use the correct Onyx network and check the action, amount, recipient and realm before signing. Manual GROW purchases use exact token allowance. Auto-sign is intended only for explicitly authorized gameplay; paid packs require manual approval. You can end your session. Never share your recovery phrase or private key. A pending wallet transaction is not a confirmed purchase; wait for confirmation and refresh the game state rather than paying twice.

If a trade fails because stock changed or a quote expired, the tested contract rolls back that failed payment. Network transaction fees may still apply. Verify the latest receipt and balance before retrying.

## Existing players and release status

The new game contract is not live yet. Old characters, NFTs, Coin balances and marketplace obligations belong to their original contract. Existing GROW is a separate token; a new game realm does not automatically move or replace it. No automatic reset or migration has been authorized. Follow the [release status](technical/gno/current-status.md) before changing versions.

For developers or reviewers: [smart contracts and economic evidence](technical/gno/unified-contract.md). For all detailed candidate prices and analysis: [economy reference](technical/gno/economy.md).
