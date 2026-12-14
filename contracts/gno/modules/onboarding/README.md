# Onboarding and cosmetics

| Source | Responsibility |
| --- | --- |
| onboarding.gno | Profession selection and starter flow |
| profession-tasks.gno | Profession tasks |
| earnings.gno | Earnings summary |
| character-nft.gno | Identity-bound character NFT |
| character-art.gno | Character artwork |
| estate-art.gno | Estate artwork |
| cosmetics.gno | Wardrobe ownership, equip and pack delivery |
| cosmetic-art.gno | Cosmetic artwork |
| grow-pack-catalog.gno | Pack contents and prices |

The [V014 builder](../../../../script/prepare-v014-release.py) adds these modules. The [V015 builder](../../../../script/prepare-v015-release.py) applies the permanent-profession and starter guards to the assembled package.

The catalog provides three cosmetic packs and twelve profession packs. Checkout is distinct from a free starter claim and requires a manual Adena approval. A visible catalog does not authorize purchases against an unverified realm.

[Pack reference](../../../../docs/grow-currency.md) · [NFT reference](../../../../docs/nft.md) · [Contract reference](../../../../docs/technical/gno/contracts.md)
