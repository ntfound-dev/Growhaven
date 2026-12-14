# Game design

This is the public game design overview. It describes the intended experience and its relationship to source. Candidate features require release verification; the document does not replace the live contract catalogue.

## Vision and design pillars

Growhaven is a cozy 3D life and business simulation where players build a livelihood in a shared village.

- Meaningful specialization: four professions provide complementary goods and services.
- Accessible progression: basic recovery and a free starting path, with no required GROW purchase.
- Player-led exchange: real players create demand; NPC trading is a bounded fallback.
- Verifiable ownership: inventory, assets and settlement follow authoritative contract state, not scene animations.

## Gameplay loop

1. Create a character, learn movement and choose an eligible profession.
2. Obtain the starter entitlement when supported by the selected release.
3. Prepare ingredients, feed, seeds or materials and maintain equipment.
4. Start work, wait for readiness, collect finished output and inspect inventory.
5. Recover character needs, sell or exchange goods and purchase necessary supplies.
6. Reinvest in capacity and equipment, fulfill orders and explore the village.

The moment-to-moment loop is care and production. The longer loop is a sustainable business with customers, facilities and specialization. There is no guaranteed income or token payout.

## Four professions

| Profession | Core loop | Dependency |
| --- | --- | --- |
| Farmer | Plant, water, fertilize, harvest | Rancher products for care, Craftsman tools, Chef food |
| Rancher | Feed, water, clean, treat, collect | Farmer feed, Craftsman equipment, Chef food |
| Chef | Prepare ingredients, cook, serve | Farmer crops, Rancher produce, Craftsman facilities |
| Craftsman | Gather, process, assemble, repair | Farmer fiber, raw materials, Chef food |

Specific products, capacity, timers and prerequisites come from the current release. Some outputs have no NPC buyer and require real demand. See [profession guide](professions.md).

## Character and world

Energy, satiety, hydration and happiness range from 0 to 100 in the World source. Each invocation of the work helper decreases these values by 3, 1, 2 and 1 respectively. Multiple work calls can occur in a batch. Rest, sleep, water and basic meals provide bounded free recovery. Food and drinks offer distinct effects; consumption must remove the appropriate item. Visual weather and day/night presentation are distinct from authoritative production state.

Home, workplace, warehouse and the village support different activities. Movement, camera and scenery do not change inventory. On-chain ownership must be confirmed before displaying an owned asset. Read-only visits do not authorize work on another estate.

## Progression and constraints

A permanent profession and one-time starter are V015 candidate rules. The intended starting entitlement is a useful set of tools, property and supplies, not unlimited production capacity. Tool charges, maintenance, animal care, production slots and warehouse capacity constrain output. Avoid forced profession changes, mandatory premium purchases or punitive offline pressure. Explain a permanent choice before confirmation.

Coin supports the everyday economy. GROW is separate and subject to its own token rules. Evaluate profit using completed sales, consumed inputs, upkeep and time, rather than nominal gross output or unsold inventory. See [economy and trading](grow-currency.md).

## Product acceptance

| Area | Acceptance condition |
| --- | --- |
| Onboarding | New player understands profession and prerequisites; one starter claim only in the candidate |
| Production | Inputs consumed exactly once, readiness and capacity checked, output collected once |
| Character | Free recovery available; food effects and stock reconcile |
| Trading | Current quote, ownership, receipt, settlement and refund validated |
| Accessibility | Mobile joystick, responsive controls and readable panels |
| Security | No client-only authority; unauthorized or duplicate actions rejected |

These are review requirements, not claims that every test has passed. See [technical reference](technical/gno/contract-api.md), [test records](../tools/tests/README.md) and [release status](technical/gno/current-status.md).

Future features, economic calibration and mainnet deployment remain gated. The game design does not authorize a new token sale.

Source: [needs](../contracts/gno/world/needs.gno), [production](../contracts/gno/world/production.gno), [starter](../contracts/gno/modules/starter/starter.gno), [workshop](../contracts/gno/world/v01-workshop.gno).
