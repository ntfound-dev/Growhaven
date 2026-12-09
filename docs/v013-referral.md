# Growhaven Referral — V0.1.3

Status: registration and activity-evidence foundation in development candidate; final qualification, rewards, leaderboards, social identity and frontend not implemented. No deployment.

## Registration and lifecycle
One immutable optional referrer selected at character creation; unique public
code derived from Player ID, shareable link. Adena wallet remains the ownership
identity. Registered = character created; Pending = activities incomplete;
Qualified = verified activity requirements met; Rewarded = award issued;
Invalid = violation. Registering alone never grants points or rewards.

Qualification requires character, Claim Starter Farm, tutorial (own harvest and
sale), profession selection, Claim Profession Starter Pack, genuine production
for the chosen profession, and qualifying trade. Existing character, tutorial
and starter data are reused; thresholds and trade eligibility need review.

## Rewards (proposals, not enabled)
1 valid: Referral Points; 5: Achievement; 10: Cosmetic NFT; 25: Exclusive
Cosmetic NFT; weekly top: Special Badge. Optional Coin/GROW rewards only from
explicit capped funding, never unrestricted minting. Final point values,
eligibility, budget, cosmetic supply and reward claim rules remain open.

## Rankings
Weekly (new qualifications during current week) and all-time. Top 10, username,
Player ID, avatar, valid count, self rank outside top 10. Reuse common ranking
engine with deterministic ties and appropriate ordered index. History pages
must not scan all players. Weekly achievements, no automatic token rewards.

## Identity and abuse
Public Player ID, username, wallet. Google, Telegram and Discord verification
through backend; never store emails, access tokens or personal details on
chain. No self-referral, duplicate, circular graph or duplicate award. Backend
risk controls for bot/multi-wallet accounts are supplementary; SC checks
activity and eligibility. Wash trades must not satisfy qualification. Require
audited thresholds, counterparties, value and settlement event deduplication.
An on-chain identity by itself cannot prove unique human ownership.

## Foundation
Candidate `contracts/v013/referral.gno` and `script/prepare-v013-release.py`
add optional CreateCharacterWithReferral while retaining CreateCharacter.
Codes are GH-<PlayerID> (chosen development convention). Only already-created
lower IDs can refer, so self/circular edges are structurally impossible.
AVL-backed immutable registration, per-parent count and bounded history
(25 rows/page) avoid global scans. Current counts are registrations, not valid
referrals; no referral points, qualification, mint or reward action exists.
The source is uncompiled/unverified until candidate build and VM tests run.

## Checklist
- [x] Registration code (candidate source only)
- [x] Player ID linkage (candidate source only)
- [ ] Activity qualification
- [ ] Referral Points
- [ ] Rewards and Achievement
- [ ] Cosmetic NFT rewards
- [ ] Weekly Referral Leaderboard
- [ ] All-time Referral Leaderboard
- [ ] Social account integration
- [ ] Anti-manipulation and security audit
- [ ] Gas/storage benchmarks at 1,000 and 10,000 players
- [ ] Frontend: Home and profile (code, copy/share, stats, milestones, history);
  Referral Leaderboard at Civic Hall
- [ ] Final audit

Combine with all V0.1.3 changes; do not deploy separate referral contract.

## Activity evidence checkpoint
The candidate records primary profession completion only after claiming the matching starter title, and seller-side completed Coin escrow orders with matching commodity role. Two distinct buyers who have completed their own starter requirements are provisionally collected; self, direct parent/child and shared-referrer peers are excluded. No credit for starting jobs, starter supplies, transfers or cancelled orders. `ReferralActivity` exposes progress without qualifying or rewarding anyone. Fungible provenance, indirect referral rings, price/value thresholds, timing, social attestation and multi-wallet/wash trading remain unresolved. Two peers is a provisional development threshold, not an approved rule. Final qualification remains blocked; no mint or payout. Candidate tests added, not run.

## Reward and ranking candidate
Source implements an atomic gated qualification transition, one non-spendable point per qualified invite, 5-valid achievement, one non-transferable GH_PROPERTY cosmetic at 10 and 25, and weekly winner badge entitlement. The two rankings reuse the common rank index. Registration and valid counts are separate. `ReferralRewards` exposes counters and both enablement flags. Both public entry points are compile-time disabled; no Coin/GROW emission and no admin bypass. Cosmetic names, one-point rule and non-transferability are provisional. A final anti-wash policy, social verification, invalidation/reversal design, budget and VM tests are still required. Qualification records transition directly to Rewarded when the point is credited; qualified timestamp is retained. No deployment.

## Social verification foundation and review gate
Private server-only HMAC/Redis binding primitive in `server/social-identity.mjs` provides atomic one-provider-subject-to-one-character and one-character-per-provider binding. Caller must already have verified provider subject, wallet control and canonical Player ID; no OAuth or wallet verification adapter, HTTP route, provider credentials or configured production store was added. Do not use frontend claims as trusted inputs. Candidate `identity-review.gno` stores only a sequence, decision and expiry per invitee; no social identifiers or PII. The disabled, unconfigured reviewer entry point is restricted to a direct configured authority wallet, rejects stale sequence, and requires a fresh approval before internal qualification. Invalid status and pre-award corrections are supported. Post-award reversal and reviewer governance remain unresolved. All reward gates remain off. Manual 1,000/10,000 index tests prepared, not measured.

Scale targets extended to 100,000 and 1,000,000 synthetic registrations, including a high-fanout referrer and bounded sampled index checks. Temporary candidate-only CI runs automatically until all shards pass; signed gas/storage and provider verification remain pending.
