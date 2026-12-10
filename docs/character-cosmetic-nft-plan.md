# Growhaven — Character NFT & Cosmetic NFT

Catatan owner 10 Desember 2026. Status: usulan desain, belum diimplementasikan. Usulan jadwal: setelah V0.1.3 agar tidak mengganggu migrasi dan pengujian yang sudah lulus; versi final perlu keputusan owner.

## Character NFT (usulan GH_CHARACTER, GRC721)
- Satu karakter utama per Player ID/wallet; pilih model laki-laki atau perempuan saat registrasi. Model 3D mengikuti preset karakter yang sudah tersedia, bukan gambar avatar statis saja.
- Mint karakter starter gratis dari sisi harga item (gas/deposit jaringan tetap berlaku). Registrasi, pencatatan Player ID, dan mint atomik; klaim ganda ditolak.
- Player ID, username, referral, Coin, profesi, achievement, social verification dan farm tetap terikat profil pemain, bukan aset yang otomatis ikut berpindah.
- Rekomendasi awal: Character NFT utama tidak dapat dijual atau ditransfer (identity-bound). Jika owner ingin avatar tradable, gunakan koleksi skin terpisah atau tetapkan aturan perpindahan karakter sebelum implementasi. Tidak boleh memperdagangkan identitas/referral.
- Migrasi: pemain existing mendapat satu entitlement mint berdasarkan profil terverifikasi, tidak membuat Player ID baru, tidak mereset nama, progres atau referral. Mekanisme anti-replay lintas realm wajib diaudit.

## Cosmetic NFT (usulan GH_COSMETIC, GRC721)
| Slot | Contoh |
|---|---|
| Hair | Gaya rambut |
| Head | Topi petani, topi koki |
| Top | Kaos, kemeja, jaket, apron |
| Bottom | Celana, rok |
| Feet | Sepatu, boots |
| Accessory | Kacamata, tas, perhiasan |
| Outfit | Set lengkap (aturan konflik slot eksplisit) |

Katalog memiliki ID model/asset 3D, metadata NFT, thumbnail, rarity jika diperlukan, compatibility rig, supply policy. Desain laki-laki/perempuan dan unisex; tidak wajib membatasi aksesori berdasarkan gender. Seluruh visual di-render pada avatar 3D, bukan panel pengujian. Default outfit gratis dan selalu tersedia.

## Wardrobe & GROW utility
- Wardrobe di rumah: preview karakter 3D, filter kategori, owned/unowned, equip/unequip dan restore default; mobile/desktop.
- Equip memeriksa owner, slot, compatibility, listing dan nonce. Satu item per slot. NFT equipped harus dilepas sebelum listing/transfer; transfer tidak boleh meninggalkan pointer outfit lama.
- Cosmetic NFT yang disetujui sebagai transferable dapat dijual di Marketplace GROW. Event/achievement cosmetics dapat nontransferable; katalog membedakan keduanya.
- Harga tetap transparan dalam GROW; pembayaran dan mint atomik, batas supply dan mint per wallet bila diperlukan. Tidak menciptakan GROW baru, tidak memaksa pembayaran token untuk core gameplay.
- Kosmetik tidak memberikan bonus produksi, Coin, score, referral atau combat; hindari pay-to-win. Tidak ada random paid loot.
- Entitlement premium lama (garden_theme, farm_banner, festival_decor) tetap dihormati; jangan menganggapnya NFT atau mint pengganti tanpa mapping satu kali yang disetujui.

## Technical gates
Gunakan satu ownership ledger canonical per collection, indeks AVL untuk ID/owner, per-slot bounded state, paginated portfolio dan metadata referensi asset. Hindari menyimpan model 3D lengkap per token. Audit mint, replay, transfer, marketplace atomicity, approvals, wardrobe, slot conflict, ownership, migration and gas/storage. Uji hanya source yang berkaitan; benchmark lama tetap berlaku untuk source yang tidak berubah. Rilis terpisah dari V0.1.3 kecuali owner menyetujui perubahan scope.

## Owner addition: optional paid welcome packs (GROW revenue)

The current free onboarding and profession starter are retained. Player connects wallet, enters username, chooses male/female character and optionally a referral, then creates character. The proposed character NFT and default outfit are free in item price, not a promise of sponsored gas. Existing Claim grants 20 Coin and initial tutorial state. Complete tutorial and choose primary profession before the existing one-time ClaimProfessionStarter; do not advance that claim or grant it twice via a paid pack.

Existing profession pack (current source):
| Role | Tools with 10 initial charges | Base property / productive NFT | Consumables |
|---|---|---|---|
| Farmer | Hoe, watering can, sickle | Starter farmland (1 productive plot in V0.1.3) | 6 wheat seed, 3 corn seed, 3 tomato seed, 3 fertilizer |
| Rancher | Milk bucket, egg basket | Starter ranch, hen, cow | 4 poultry feed, 4 cattle feed, 8 water, 2 animal medicine |
| Chef | Knife, pot, oven | Starter kitchen/cafe | 6 wheat, 4 eggs, 4 milk, 4 vegetables, 4 water |
| Craftsman | Hammer, saw, anvil | Starter workshop | 8 wood, 4 stone, 4 iron ore, 2 cloth, 2 parts |

Separate optional welcome pack offer after registration (also accessible from wardrobe/shop later). Initial catalogue pricing/counts selected under owner's delegated design decision on 10 December 2026; implementation and treasury activation still pending.

| Pack | Price (GROW) | Cosmetic NFTs | Character NFT + cosmetic NFTs | Fixed contents (each item is one NFT) |
|---|---:|---:|---:|---|
| Free | 0 | 0 | 1 | Character NFT and standard non-NFT default clothing |
| Village Style | 5 | 3 | 4 | Village shirt, village trousers/skirt, straw hat |
| Adventurer | 15 | 6 | 7 | Adventurer jacket, trousers, boots, hat, backpack, glasses |
| Founder | 30 | 9 | 10 | Founder jacket, trousers/skirt, boots, hat, backpack, glasses, hairstyle, commemorative badge, alternate founder cape |

The Character NFT is minted once regardless of pack choice, not sold again in each pack. The totals exclude the separate profession starter NFTs: Farmer 4, Rancher 5, Chef 4, Craftsman 4. Default clothing is not a separate NFT. Every paid item has its own fixed catalogue ID and metadata; male/female model variants do not mint two tokens. Backpack, glasses, badge and cape are wardrobe accessory alternatives unless separate slots are explicitly implemented; no promise that all nine items can be worn at once. Each tier has distinct item designs. Purchase at most once per tier per Player ID; buying another tier grants its own items only, not the free starter again. Paid wearables are intended to be transferable except the commemorative Founder badge, proposed identity-bound; final trade rules require verification. Founder is a cosmetic theme, not investment, equity or entitlement to project profits. No artificial scarcity or time limit assumed. All prices are testnet catalogue starting prices in GROW, not fiat or market-value estimates.

All players retain the free starter regardless of paid choice. Paid packs add wearable NFTs only under this proposed non-pay-to-win policy; no extra Coin, production assets, farming plots, referral reward, or power. Show actual male/female-compatible models and item preview, clearly show fixed contents and cost, allow Skip, avoid random paid loot. A pack purchase need not be a prerequisite for character creation. Purchase/retry must never cause duplicate base entitlement. One purchase of each one-time pack per Player ID; limits/supply/availability to be decided.

### Revenue settlement
Existing immutable GROW BuyPremium catalog only supports garden_theme, farm_banner and festival_decor. Its revenue is held locked in the GROW vault, with no general revenue withdrawal path. It cannot simply be reused as a wearable-pack revenue withdrawal mechanism. New pack settlement requires a reviewed separate shop or market extension using existing GROW TransferFrom, exact allowance, expected price/version, mint eligibility and atomic rollback. Proposed recipient is a dedicated revenue treasury with explicitly approved address, separate from vesting vault, conversion pool and order escrow; no arbitrary recipient, mint of GROW or hidden fees. Record sales, gross GROW revenue and pack IDs. Treasury control, refund policy, revenue use and pricing require owner approval. Revenue in GROW is not guaranteed fiat revenue; at observed block 1746841 all 100M GROW remained in vault, and actual sales require distribution/available player balances. No launch/distribution or payment is authorized by this plan.

Implementation proposed for the next release following V0.1.3, subject to owner scope decision. No SC changes, purchases, deployment or CI benchmark reruns.

### Catalogue revenue example
At 10,000 players and 6% purchasing exactly one paid pack, 600 sales result in 3,000 GROW if all buy Village Style, 9,000 GROW if all buy Adventurer, or 18,000 GROW if all buy Founder. These are hypothetical gross receipts, not projected profit or a guarantee of token demand. Catalogue revision v1; store prices as 5,000,000 / 15,000,000 / 30,000,000 micro-GROW (6 decimals). Validate fixed item counts and atomically mint all pack contents or revert payment. No contract changes in this documentation commit.


## Owner addition — productive profession packs (10 December 2026)

The owner explicitly wants profession-specific paid packs with actual productive NFTs (land, cows, etc.). This extends the earlier cosmetic-only scope: the free starter and separate cosmetic welcome packs (5/15/30 GROW) remain unchanged. Profession bundles below are a distinct optional catalogue, selected after primary profession and free starter claim. During onboarding show preview, but do not mint productive assets until profession and capacity are verified. Prices/counts are initial delegated design decisions, not implemented contracts.

| Profession | Pack | GROW | Extra productive NFTs | Fixed contents |
|---|---|---:|---:|---|
| Farmer | Basic | 15 | 2 | 2 farmland expansion NFTs |
| Farmer | Plus | 35 | 4 | 3 farmland expansions + 1 fence NFT |
| Farmer | Pro | 60 | 7 | 5 farmland expansions + 2 fence NFTs |
| Rancher | Basic | 15 | 2 | 1 cow + 1 hen |
| Rancher | Plus | 35 | 4 | 1 barn expansion + 1 coop expansion + 1 cow + 1 hen |
| Rancher | Pro | 60 | 7 | 1 barn expansion + 1 coop expansion + 1 apiary land expansion + 1 beehive + 1 bee colony + 1 cow + 1 hen |
| Chef | Basic | 15 | 2 | 1 Chef facility expansion + 1 blender NFT |
| Chef | Plus | 35 | 4 | 2 Chef facility expansions + 1 blender + 1 coffee machine |
| Chef | Pro | 60 | 5 | 3 Chef facility expansions + 1 blender + 1 coffee machine |
| Craftsman | Basic | 15 | 1 | 1 Craftsman facility expansion |
| Craftsman | Plus | 35 | 2 | 2 Craftsman facility expansions |
| Craftsman | Pro | 60 | 3 | 3 Craftsman facility expansions |

Proposed consumable extras (not NFT, must fit Warehouse and normal stock caps):
- Farmer Basic/Plus/Pro: wheat seeds 6/12/18, corn seeds 3/6/9, fertilizer 2/4/6.
- Rancher: poultry feed 4/8/12, cattle feed 4/8/12, water 8/16/24; Pro additionally sugar syrup 4 and animal medicine 2.
- Chef: wheat 6/12/18, eggs 4/8/12, milk 4/8/12, vegetables 4/8/12.
- Craftsman: wood 12/24/36, stone 6/12/18, iron ore 6/12/18, cloth 4/8/12, parts 4/8/12.

Total NFTs after free character and profession starter, excluding optional cosmetic purchases:
| Profession | Free | Basic | Plus | Pro |
|---|---:|---:|---:|---:|
| Farmer | 5 | 7 | 9 | 12 |
| Rancher | 6 | 8 | 10 | 13 |
| Chef | 5 | 7 | 9 | 10 |
| Craftsman | 5 | 6 | 7 | 8 |

The rancher free pack already includes one hen and one cow. Pro adds a hive and a separate colony (two real NFTs); normal placement, feeding, water, health and production rules apply. The Chef/Craftsman facility base is three and max six; the Pro bundle adds three expansions, not three new standalone businesses. Farmer max land remains 24 and each expansion grants one plot. Craftsman starts with hammer, saw, anvil; do not create duplicate typed tools just to equalize NFT counts. Chef must not already own the paid typed tool. If the exact bundle cannot fit, reject before payment and show reason; no partial delivery or substitute without an explicit updated quote. One paid profession tier per Player ID (not cumulative, no secondary role purchase); any future upgrade path must deduct already granted entitlements and be separately designed. Preserve the usual Coin purchase/craft routes for free players; paid productive assets accelerate progression and therefore introduce an economic advantage unlike cosmetic-only packs. This is a deliberate new design direction and requires review of NPC quotas, supply/faucets, referral and ranking fairness, and player-to-player crafting demand. Do not promise earnings or resale value. No direct Coin or GROW bonus, automatic production, bypass of care, or guaranteed buyback. Revenue goes to dedicated reviewed treasury, atomic payment and canonical NFT mint, no new GROW supply. Use separate catalogue IDs, quote version and per-player receipt; no duplicate starter, capacity bypass, or cross-realm entitlement replay. No migration, launch, purchases or contract changes authorized by this design note. Proposed V0.1.4 alongside character/cosmetic system.
