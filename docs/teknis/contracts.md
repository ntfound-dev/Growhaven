# Smart contracts and release assembly

## Source layout

| Location | Responsibility |
| --- | --- |
| [contracts/world](../../contracts/world/README.md) | Farm identity, production, inventory, needs, animals, tools, facilities and World economy |
| [character-starter](../../contracts/modules/character-starter/README.md) | Character profile and starter claims |
| [player-progression](../../contracts/modules/player-progression/README.md) | Player state, equipment, fences, rankings and referrals |
| [onboarding-cosmetics](../../contracts/modules/onboarding-cosmetics/README.md) | Profession onboarding, earnings, character NFT, artwork, wardrobe and packs |
| [contracts/grow](../../contracts/grow/README.md) | GROW token and reward accounting |
| [contracts/settlement](../../contracts/settlement/) | Market, conversion, NFT listings, orders, services and telemetry |
| [contracts/legacy](../../contracts/legacy/README.md) | Historical realm source |
| [contracts/release](../../contracts/release/README.md) | Historical manifests and approvals |

The three named feature modules are active inputs. They replace the previous source-directory names v012, v013 and v014 without changing Gno bytes. They are not three additional deployed contracts.

## Assemble V015

Run from the repository root with Python 3 and a clean checkout:

```sh
work="$(mktemp -d)"
python3 script/prepare-v015-release.py "$work/candidate"
cat "$work/candidate/manifest.json"
```

The World base is staged by prepare-world-v01-local.py. The V012 builder adds character/starter source and stages Market. The V013 builder adds progression and referral modules. The V014 builder adds onboarding and cosmetic source. The V015 builder applies permanent profession and production guards, changes the package namespaces to V015 and hashes the staged files.

The output contains growhaven_v0_1_5, growhaven_market_v0_1_5 and manifest.json. GROW is a separate existing dependency. The manifest includes source_commit, realm addresses, SHA-256 digests and broadcast_authorized=false. This is a development candidate, not a deployment authorization.

## Verify a directory-only change

Compare the package file digests from the pre-change and post-change build; source_commit will differ. Require every production file and its digest to match. Do not edit package declarations or skip a file to obtain a match. The new module paths are verified independently against the original Git blobs. Run the candidate CI for actual GnoVM and signed local tests.

## Contract responsibilities

Onboarding establishes a character, a permanent primary profession in V015, and one starter claim. Production checks matching profession, starter property, slot availability, stock and elapsed time. Collection must validate the job and inventory capacity. Secondary-business mutations remain rejected in the V015 package. Movement, scene layout and camera state do not change the ledger.

Market settlement checks realm/actor, ownership, price, quantity, authorization and available balances. Pending wallet operations cannot be treated as confirmed writes. NFT presentation does not establish ownership, and a wardrobe equip action is distinct from a transfer.

## Release boundary

Onyx network: onyx-1. V015 uses separate immutable World and Market namespaces. The default frontend route remains V013 until public verification supplies the required proof. Do not use an older release's source proof to authorize V015 or redeploy a package that is already present.

[Deployment checklist](deployment.md) · [Wallet](wallet-autosign.md) · [Current status](current-status.md)
