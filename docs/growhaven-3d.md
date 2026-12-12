# Gameplay guide

Open [Growhaven](https://growhaven-pi.vercel.app/). Local play does not require a wallet. Onyx uses an Adena account and a separate testnet ledger.

## Controls

Use the joystick on mobile or WASD/arrow keys on desktop. Approach an object and select Interact. The HUD provides camera, zoom and minimap controls. Map directions do not teleport the character.

## Getting started

1. Connect Adena for Onyx; check the account and network.
2. Create a character and complete the starter flow for the selected release.
3. Choose a profession when available. V015 introduces a permanent profession and a free starter, but its public route is not yet enabled.
4. Visit a workplace, check ingredients, start production and collect finished goods.
5. Sell or exchange goods in the village.

Monitor hunger, thirst, energy and happiness. Rest at home. Onyx stock is refreshed after confirmation.

If a transaction is pending, review its receipt or Adena history before retrying. See [professions](professions.md), [economy](grow-currency.md) and [release status](teknis/current-status.md).

## Wallet and auto-sign

Growhaven uses Onyx testnet. Connect your main Adena account; if the wallet is on another network, select Switch network and approve the change in Adena. If a session account is selected in Adena, return to the main account first. If Onyx is missing, add it in wallet settings.

Open Auto-sign from the HUD, choose 10, 20, 30 minutes or 1 hour, read the notice, and approve in Adena. The spending limit is 0.5 testnet GNOT per grant regardless of duration. The remaining time is shown in the panel. To change duration after approval, end the previous session and authorize a new one. Reloading loses the local signing key, not the existing grant. Do not resend a pending request; check Adena activity first.

Auto-sign is optional and limited to supported gameplay actions. Use a disposable testnet wallet. GROW pack purchases and reviewed market/NFT transactions require manual approval. Features depend on release availability; see the [wallet guide](teknis/wallet-autosign.md).

## Environment and home

The same visual clock, atmosphere, tree models and night lights are used by Farmer, Rancher, Chef, Craftsman and the public village. The visitor scene also uses the shared atmosphere, vegetation, lights and home builders; visited production buildings retain a deliberately simplified read-only snapshot shell. Layouts and decor vary by estate. No visitor can recover energy or produce goods on another player's behalf.

Drag horizontally to orbit and vertically to tilt the camera. Roofs and camera-facing walls fade out indoors and restore outside; collision stays active. Trees fade only when they obstruct the avatar. Sunrise (05:00–07:00), daytime (07:00–17:00), sunset (17:00–19:00) and night (19:00–05:00) follow local device time. Visual rain is generated independently of contract weather. Windows and lanterns illuminate at dusk. The sky, weather and lighting are presentation only.

Approach the bed to sleep. Both character genders use the same eye and body animation, and a single deformable quilt rises over the body and settles when waking. It does not move the bed or alter recovery transactions.

### Visual evidence and audit

- [Prior visual screenshots: portrait, landscape, desktop and profession estates](https://github.com/ntfound-dev/Growhaven/actions/runs/48812105648#artifacts) — evidence from commit `040385d`, before the quilt update; eleven browser jobs passed and one was cancelled by the next update.
- [Quilt update CI and screenshot artifacts](https://github.com/ntfound-dev/Growhaven/actions/runs/48813533672#artifacts) — commit `e2a96a6`; the initial run failed its frontend coordinate assertion, corrected in the subsequent change.
- Latest screenshot and CI evidence: [Browser workflow](https://github.com/ntfound-dev/Growhaven/actions/workflows/browser-acceptance.yml). Verify the commit SHA before comparing images.

Audit checklist: both genders; full sleep and wake sequence; no duplicated quilt, stable furniture and collision; opaque restored exterior; four independent HUD visibility combinations; portrait, landscape and desktop; dawn, night and rain; shared scene modules during travel; no changes to signing or contracts. Dedicated before/after screenshots of sleep and night lighting are still outstanding. The historical screenshots linked above do not prove those new states. Archived contract and documentation history remains isolated; only superseded active scene code was replaced.

### Regional landscapes

| Estate | Surroundings |
| --- | --- |
| Farmer | Green rolling hills, broadleaf woodland and cultivated greens |
| Rancher | Low open hills, sparse trees, warmer grass and a distant lake |
| Chef | Coastal views, maple-rich woodland and more flowering ground cover |
| Craftsman | Steeper rocky ridges, conifer woodland and muted greens |
| Village | Mixed woodland and coastal mountain panorama |

The single `landscape-profile.mjs` catalogue drives the owner and visitor scenes. Farm workspace changes replace the panorama and woodland buffers instead of adding another active backdrop. Weather, daylight, lighting, map geometry and contract rules remain shared. Local resource tree IDs are retained. Visual inspection of the latest regional panorama screenshots is pending CI.

Regional perimeter detail uses batched crop rows, meadow brush, flowering clusters or exposed rock according to the area. Shared shoreline curves keep decorative soil and sand on the landward side of the water. These props are outside the playable boundary and have no production or collision state. The Chef estate also has denser flower clusters on verified clear green ground. Latest visual evidence must be checked before claiming visual completion.

Night visibility uses a cool moonlight fill so walking remains readable. Gate lanterns stay lit day and night, and gate signs are fixed to the beams (no camera-facing sprites). Each active crop plot, Rancher district, and Chef/Craftsman workplace has a small local lantern; portal and public lights are separate infrastructure. These are visual fixtures only.

### Planned lamp NFTs (not deployed)

A placeable lamp asset is proposed for every profession, with stable slots attached to owned land/workspace. A future contract must validate ownership, plot/worksite, capacity and one equipped lamp per slot; transfer/remove must update the placement atomically. Free portal/public infrastructure remains independent of ownership, and basic night visibility must remain available without paying. No NFT mint, purchase, token price, ownership claim or contract change is included in this visual release. Visit views must show only confirmed placements once that feature exists.

The shared night sky has one shaded lunar disc, using the local clock and procedural cloud cover. Its stylized night arc crosses the default north-facing panorama. Outdoor camera drag raises the aim near the upward drag limit to inspect the sky, keeping the original minimum orbit elevation and pitch bounds. Normal gameplay framing and indoor camera limits are unchanged. Buildings, mountains, clouds and camera direction may still obscure the moon naturally. Visitor views retain their fixed follow camera.

Door collision recovery: an already overlapping player may move away from the collider when clearance strictly improves. New overlaps and deeper penetration remain blocked; the independent room perimeter and closed-door guards are unchanged. This addresses a possible movement trap near the inward-opening farmhouse door. Physical mobile confirmation is outstanding.

Mobile orientation and identity: Village and profession estates now use the same visual viewport sizing as the farm, with delayed reconciliation after device rotation. HUD movement and interaction controls stay anchored to the visible game surface. On-chain avatars are shown only with an owner-matched gender; transient profile reads do not substitute a male avatar. Read-only estate visits use the visitor's verified appearance, not the estate owner's. Browser rotation and owner matching checks were added; physical mobile verification remains required.

Avatar follow-up: the local avatar in Farm, Village, Chef/Craftsman estates and read-only visits now uses the same mesh rig. A scene identity is tied to chain, realm and account; incomplete reads retain a verified immutable gender while conflicting readings are logged. Unqualified Village URLs use the current default release, not the historical V012 realm. Explicit historical routes remain unchanged. The rig test measures actual hair mesh visibility and joint identity; the connected browser fixture checks the visible hair count. A real-device reproduction is still required.

Scene loading now waits for a rendered frame containing the verified character, rather than merely the first environment frame. Village startup checks the independent character read and cached identity while unrelated market reads continue. Registered players with an unresolved character remain on the loading board with timeout recovery. Guest browsing and pending wallet recovery remain available after identity resolution; neither grants a fabricated character. A delayed-profile browser fixture checks the gender and actual hair mesh count at the reveal event.

Public Village garden refresh: garden shrubs and perimeter hedges now use one static instanced batch of pointed, folded leaves in three tiers, with three foliage palettes and varied silhouettes. Existing garden clearance and portal gaps remain in force. Profession landscapes are unchanged in this pass. The geometry test checks the actual leaf footprint, and browser acceptance checks the batch and existing path clearance.

Civic Hall in the active public village has a two-storey cream-and-stone exterior, green roof, local-time clock, fixed nameplate and a walkable ground-floor lobby. Double doors open on approach and stay open in the lobby; collision follows their state. The upper level is architectural only, and cuts away when the player enters. Two counters and waiting benches are decorative; the existing Civic Hall GROW exchange remains the actual transaction interface. No new wallet or contract actions. Tests cover doorway access and collision; mobile appearance still needs visual confirmation.

Civic Hall interior detail pass: timber wall trim, archive shelves, reception and GROW Exchange labels, patterned carpet, desk ledgers, lamps and potted plants. The camera tracks the character at a bounded indoor zoom. Public Village HUD has independent open-by-default preferences; explicit player collapse is still respected. On a temporary wallet check the previously verified in-scene appearance remains display-only. Guest/recovery browsing uses an explicitly labelled traveler preview, not a fabricated on-chain gender; registered players with a known account and unresolved character still wait for verification. No signing or contract permission changes. Physical mobile rendering remains to be checked.

Public livestock district: the active village storefront moved inward to (18, 12) and faces west toward its approach (14.5, 12). Road, map marker, frontage detection and collision use that same placement. The timber trading shed has a fixed sign, feed props and porch lamps. Livestock uses the same timber station frame and circular icon tabs as Quest Board; catalog, checkout, player market and land actions are unchanged. Historical World Full coordinates are unchanged. Actual mobile appearance still requires confirmation.

The livestock trading post now has three labelled counter sections, fenced poultry and cattle displays, an apiary display, troughs and a wider courtyard. Display animals are decorative only; their idle motion uses the existing scene loop. Checkout groups the existing verified breeding, beekeeping and expansion offers without changing prices, commands or profession restrictions. Land and player-market routes remain unchanged. Counter labels are visual; the existing station panel handles all transactions. Mobile rendering and performance remain unverified.

Livestock frontage correction: the trading shed now faces south (+Z), toward the default camera and character approach at (18, 15.5). Pens and building collision share a rotation-aware footprint; roads, interaction and minimap are aligned. Village entry and the affected module chain use a new asset revision to avoid reusing the previous scene. Browser acceptance checks the actual active scene reports all three display pens and the new frontage. The previous production deployment was READY, but its appearance on the reported phone remained old; direct device-cache causation is not verified.

Livestock detail pass: 192 instanced terracotta roof tiles, timber gable bracing, raised nameplate, counter joinery and shelving, flower planters and paving inlays, animal shelters and varied pen surfaces. Forecourt planters have collision outside the customer approach; transactions are unchanged. Startup regression checks the revised module URL. Physical mobile visuals and performance remain unverified.

Current livestock building (supersedes the earlier display-yard design): one trading hall with three service bays for animals and bees, the player market, and ranch property. All display pens, decorative animals, and detached planters are removed. The frontage faces west toward the town approach (13.9, 12); the road endpoint is derived from that same layout. Camera orbit remains player-controlled. The pure livestock layout owns station placement, facing, footprint, navigation and courtyard dimensions. The renderer uses one building module, and the previous display and detail modules are removed. Existing station panel and purchase rules are unchanged. Live mobile rendering still needs confirmation.

The current frontage is verified against the transformed model normal, road endpoint and collision boundary, rather than a camera angle. The new Civic Hall browser assertion belongs to the active public village route; the legacy fixture checks that its old model remains unchanged.

## General Market Hall

The active public village has a walkable covered market with a permanently open southern entrance, six interior stalls, a central aisle, a tiled roof and a cutaway camera. One market layout defines the approach, room, stall footprints and minimap dimensions. Farmer, Rancher, Chef, Craftsman and Daily Needs are overlapping catalog filters, not profession permissions. Sell and Player services retain existing signed actions; NPC prices and availability still come from the existing catalogs. Daily Needs offers a Chef service entry when the selected realm supports it, not invented NPC meal prices. Older explicit realms retain their original storefront. Physical mobile rendering has not yet been verified.

Market alignment follow-up: keep the north station row at the existing coordinates. The east-west road remains straight and a short spur connects the Civic Hall approach. Stalls face the central aisle and wall lights remain visible during the roof cutaway.

The Market Hall arcade replaces solid front and side walls with seven curved timber arches and visible stone counter-height barriers aligned with existing collision. A projecting gable marks the southern entrance. Each department has its own painted canopy and recognizable stock: seeds and crop supplies, feed sacks, cooking ingredients, timber and metal, daily food and drinks, or ledgers and coins. All six stalls face the aisle. The earlier solid shell is replaced in place, not layered over a second model. NPC pricing, signing and station interactions are unchanged. Browser markers and geometry checks verify the architecture; physical mobile appearance has not been inspected.
