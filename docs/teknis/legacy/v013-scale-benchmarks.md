# V0.1.3 index capacity evidence

Previous suite: [run 48434551135](https://github.com/ntfound-dev/Growhaven/actions/runs/48434551135), commit `b0b61e1f2fd6abfc832c2ad2fe8dd363329ce7e2`. All nine tests passed and the temporary workflow disabled itself. Million leaderboard: 10m 27.13s, 2564700 KiB peak RSS; referral: 28m 43.61s, 8417180 KiB peak RSS. Do not rerun those tests without relevant source changes.

## Additional independent million-record tests

- `farm` — world, `TestV013ScaleFarm`, pending CI.
- `ordinal` — world, `TestV013ScaleOrdinal`, pending CI.
- `character-profile` — world, `TestV013ScaleCharacterProfile`, pending CI.
- `character-name` — world, `TestV013ScaleCharacterName`, pending CI.
- `coin-order` — world, `TestV013ScaleCoinOrder`, pending CI.
- `barter` — world, `TestV013ScaleBarter`, pending CI.
- `animal` — world, `TestV013ScaleAnimal`, pending CI.
- `property-kind` — world, `TestV013ScalePropertyKind`, pending CI.
- `property-listing` — world, `TestV013ScalePropertyListing`, pending CI.
- `tool` — world, `TestV013ScaleTool`, pending CI.
- `grow-commodity` — market, `TestV013ScaleGrowCommodity`, pending CI.
- `grow-nft` — market, `TestV013ScaleGrowNFT`, pending CI.
- `grow-order` — market, `TestV013ScaleGrowOrder`, pending CI.
- `grow-order-owner` — market, `TestV013ScaleGrowOrderOwner`, pending CI.
- `grow-service` — market, `TestV013ScaleGrowService`, pending CI.

Each job inserts one million distinct keys into the actual candidate index implementation, samples lookups and validates boundary/mutation behavior where applicable. Farm uses full farm records; it may exhaust runner resources, which must be reported as a failure, not silently replaced with shared objects or a smaller dataset. Character profiles and names, market listings and owner indexes are separate capacity measurements; these results do not establish combined resident capacity. Tests do not mint NFTs, settle funds, run actual player transactions, measure chain storage/gas or establish concurrent throughput. Additional GRC721 ownership and full transaction lifecycle benchmarks are separate work.

Workflow runs only when its own benchmark files or workflow change. Subsequent test-only edits select the corresponding suite. Use GitHub Actions **Re-run failed jobs** for transient failures; for relevant production changes manually dispatch only affected suites. Do not rerun previously passing suites for unrelated changes. No signing or deployment.
