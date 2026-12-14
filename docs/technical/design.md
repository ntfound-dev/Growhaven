# Growhaven — Design system

Status: implementation baseline, 9 December 2026. Source reviewed at `cc523ebdee783b3cd8f881e410a6c085cd43e469`. The current source default is V0.1.3; see release status for activation evidence. This file records the actual Quest Board-derived palette and the acceptance rules; it does not assert that every viewport or wallet flow has passed. See [world-first UI/UX specification](../teknis/legacy/ui-ux-redesign.md) for earlier research and [current status](gno/current-status.md) for release context. No private GDD content is included.

## A. Visual direction

A warm, stylized farming and village game, not a SaaS dashboard. Think of the handcrafted warmth of Stardew Valley and Animal Crossing as inspiration, not assets to copy. The actual Growhaven scene, timber signboards, paper records, crops, animals, sacks, coins and tools determine the UI. Keep the player visible during ordinary gameplay. One memorable focal point per screen: the item, illustration, reward or main action. English player-facing copy, sentence case, with consistent action and completion verbs.

## B. Source of truth

`app/styles/palette.css` owns the shared tokens. Auto-sign (`village-session-ui.css` and `game-ui.css`) is the primary reference for compact interaction panels. Quest Board remains the reference for data-heavy tabs and lists. Directory and destination panels share the Auto-sign compact width, header and action tokens. Use content-sized panels instead of full-height blank sheets; preserve existing interaction and wallet rules. In portrait mobile, compact destination and facility/market sheets are centered horizontally and vertically; desktop and short landscape retain side placement for gameplay visibility. Quest Board retains its existing bottom placement, tab and balance layout. Civic Hall embeds the existing GROW exchange controller directly in its station panel when the player is nearby, with Produce and Convert tabs. Distant directory selection only offers directions; pending exchange requests prevent leaving. Other exchange stations retain their existing dialogs. Show the connected world wallet independently from market verification. Unknown balances use a dash, never a fabricated zero. A failed verification offers refresh without requesting a new wallet connection; all writes remain locked until the market scope and funds are verified. Sell produce uses a compact player-facing action, owned-stock labels and item art, not raw technical fields. Titles and descriptions stay left-aligned; action labels and icons are centered inside their controls. Motion reference: [Gno Faucet Hub](https://faucet.gno.land/) and its public [animation implementation](https://github.com/gnolang/faucet-hub/blob/main/src/stores/faucetDetail.ts). Adapt the coordinated reveal, backdrop and loading feedback, not its colors or full-page scaling. Shared game motion is 320ms entrance, 200ms exit and 220ms controls, with decelerating easing. Native dialogs retain their normal focus/close semantics; modern browsers may animate visual exit and loading reveal, with an entrance-only fallback. Station sheets and Auto-sign fade without moving hit targets. Never animate inventory rows or the 3D canvas, delay a real wallet status, or simulate progress percentages. Honor prefers-reduced-motion.

| Token | Exact value | Use |
|---|---|---|
| paper-wood | #6B4A2B | Timber header/frame |
| paper-paper | #FBEFC9 | Paper surface |
| paper-ink | #3B2A14 | Primary text |
| paper-muted | #574229 | Secondary text |
| paper-line | #A58657 | Row separators |
| paper-on-wood | #FFF6E4 | Header/button text |
| paper-gold | #F2C14E | Selected tab/coin |
| paper-gold-line | #B58A36 | Gold outline |
| paper-chip | #E4D2A9 | Neutral chip |
| paper-tab | #F4DFAC | Inactive tab |
| paper-forest | #354D3B | Section emphasis |
| paper-primary | #56734B | Main action |
| paper-primary-line | #1F3A16 | Button edge |
| paper-reward | #946021 | Reward text |
| paper-focus | #91672C | Keyboard focus |
| paper-warning | #F8DEA0 | Warning fill |
| paper-warning-line | #BA8C32 | Warning edge |
| paper-warning-ink | #4D3516 | Warning text |
| paper-danger | #943B2A | Destructive action |
| paper-danger-line | #A34432 | Destructive edge |
| paper-backdrop | #161B15B8 | Dialog backdrop |
| paper-frame-shadow | #3B2A1466 | Timber depth |
| HUD surface | #6B4A2B (paper-wood) | All Village and estate HUD buttons |
| HUD text | #FFF6E4 (paper-on-wood) | 12px Public Village labels; 14px estate labels |
| HUD edge | #3B2A14 (paper-ink) | 2px border, 4px lower edge |
| HUD active | #F2C14E (paper-gold) | Gold Auto-sign icon and dot; selected toggle edge |
| HUD location | #FBEFC9 (paper-paper) | Passive pinned location and objective plaques; Public Village has a 2px wood outline |

The previous green HUD design is superseded. Existing green variables remain temporarily for out-of-scope farm, ranch and wallet code; they are not the HUD design standard and must not be used for new HUD controls.

Typography: `--paper-display: Georgia, serif`; `--paper-body: system-ui, sans-serif`. Target 12px minimum in stations, 12px in Public Village HUD controls, 14px in estate HUD controls and dialogs; 16px on mobile text inputs; headings 22–24px and 17px primary action. Body line-height 1.35–1.5; keep copy under 80 characters per line where practical. Radius 10px, primary radius 14px, primary minimum height 54px, content gutter 12px, bottom 16px.

Calculated WCAG contrast (opaque token pairs, not a rendered accessibility audit): ink/paper 11.98:1; muted/paper 8.25:1; cream/wood 7.41:1; cream/primary 4.95:1; danger/paper 6.27:1; HUD cream/wood 7.41:1.

## C. Component contracts

| Component | Default | Interaction |
|---|---|---|
| Timber header | 3px wood frame, cream text, 22–24px Georgia, 52–54px header minimum; Quest Board uses an 80px header grid | Close button 34–36px minimum; visible focus; keep header sticky where useful |
| Paper | One surface, thin row separators, no nested decorative cards | Scroll content rather than horizontal overflow |
| Chip | Neutral chip or paper-tab, rounded | Active gold, explicit aria-pressed, fine-pointer hover paper-tab |
| HUD control | Timber, 2px ink border with 4px lower edge, cream labels below icons | Public Village: 44px high actions, 20px icons and 12px labels; Directory/Phone circles 56px with 22px icons and 12px labels below. Active Auto-sign: gold icon and dot. Location and objective plaques are non-interactive; keep the center clear. On landscape screens at least 640px wide and at most 480px high, when the wallet strip is hidden, title, gate and HUD actions share one top row. |
| Icon tab | Quest Board 40px circle, 24px icon, 2px wood edge, 12px label | Gold on selection; no decorative animations |
| Primary | 54px minimum, 2px dark border, 6px lower edge, 14px radius, cream Georgia 17px | Active shifts 4px, hover hud-action where used, disabled .55; keep one emphasized action per decision |
| Destructive | Transparent, danger text and 2px danger edge, 44px minimum | Explicit confirmation if destructive; no preselected consent |
| Warning | Warning fill, warning ink, 1px warning edge, 7px radius | Actionable message; technical diagnostics logged to console |
| Empty | Transparent surface, existing item art when helpful, 22px heading, short copy | One relevant action only if actually supported |
| Coin | Gold or reward text, tabular quantity | Authoritative balance only, never invent a missing balance |
| Modal | Paper, 3px wood, dark backdrop, 14px body | Focus return, block conflicting movement, reduced motion; max-height based on viewport |

Navigation controls are not transaction CTAs. Disabled actions remain disabled according to the actual controller. Do not move or duplicate listeners to make a panel look functional.

## D. Acceptance rules

- At 360px width and short landscape, no horizontal overflow. A primary action must be fully visible in the initial decision view where possible; if required security text makes scrolling unavoidable, keep it accessible without hiding warnings. Test actual bounding rectangles, not only source CSS.
- Every decision screen has one visually dominant action or focal element. Do not use layered decorative cards, gradients as decoration, identical shadowed rounded cards, spaced ALL CAPS kickers, middle-dot metadata, trailing arrows, split-colored/italic titles, meaningless numbers or motion on every surface.
- Text is readable at the minimum sizes above. Visible keyboard focus and reduced-motion support. Text or icon plus text conveys status, not color alone.
- Use game vocabulary and consistent verbs. Never display raw errors in player-facing screens. Log technical diagnostics to the developer console; keep actionable recovery copy in the UI. Entry, wallet recovery and approval share the same loading board. Distinguish pending, confirmed, failed and unavailable. Never promise a reward or inventory item before confirmation.
- Verify actual screenshots at portrait 360px, desktop and short landscape. Review composition against the scene, remove at least one nonfunctional accessory during redesign, and check controls with actual browser input. Automated CI screenshots are evidence, not a substitute for human visual review.

## E. Surface inventory and audit

All entries below refer to existing source. "Migrated" means CSS ownership moved, not visual acceptance.

| Surface | Source owner | Status / outstanding |
|---|---|---|
| Quest Board, ranks, referral | assets/quest-board-ui.css, quest-trade-ui.css, village-leaderboard.css | Reference; validate primary action and scroll on 360px |
| NPC Market | assets/village-market.css | Migrated; corrected four remaining 10–11px declarations; verify computed cascade |
| Livestock Exchange | assets/village-livestock-ui.css | Migrated; validate NFT and checkout states |
| Civic Hall, GROW | assets/grow-exchange.css, grow-exchange-forms.css, grow-exchange-review.mjs | Migrated; manual approval and exact allowance tests required |
| Chef and Craftsman | assets/estate-production-ui.css, estate-production-ui.mjs | Shared production book; verify slot selection and pickup |
| Home and Warehouse | assets/home-warehouse-ui.css, warehouse-ui.mjs | Shared stock view; do not invent transfer ledger |
| Directory and HUD | assets/village-directory.css, village-hud.css, village-menu-ui.css, graphics-ui.css, world-hud.mjs | Round 2: shared Village and estate HUD uses timber. Farm/ranch/wallet excluded from this round; older green tokens are not a design exception. |
| Town Feed | assets/town-feed-ui.css, town-feed.mjs | Fictional clips; hidden in private estates |
| Farmer | assets/farmer-fields-ui.css, farm-journal-ui.css, equipped-tool-ui.mjs | Migrated; verify actual NFT reader and field actions |
| Rancher | assets/ranch-care-ui.css, live-ranch.mjs, animal-workspace.mjs | Migrated; live/practice separation, verify selected care action |
| Wallet and Recovery | assets/farm-wallet-ui.css, village-session-ui.css, village-recovery-ui.css | Migrated; safety review and real Adena tests still required |
| Launcher/loading | launcher.css, assets/entry-ui.css | Migrated; original art and real loading status, no fake percentage |
| Base and legacy | style.css, village.css, assets/player-ui.css | **Open**: old cascade and compact text remain; migrate by actual visible surface, not global search/replace |

Static audit at the baseline: declarations below 12px found in 74 rules in style.css, 81 in village.css, 13 in player-ui.css and 4 in village-market.css (simple regex scan, includes legacy and overridden rules, not computed styles). This checkpoint fixes four market rules, two field HUD rules and a redundant recovery link. Remaining declarations must be traced by mode and viewport before removal. Identical rules can be intentional inside different media queries; do not delete blindly.

## F. Verification order and release gate

1. Keep the Quest Board reference and common palette stable.
2. Verify CI on the latest main commit, not a prior SHA. Fix actual regressions; update obsolete copy/style assertions without dropping safety assertions.
3. Capture rendered screenshots at 360px, landscape, desktop and each profession; inspect them. Verify menu, empty, disabled, pending, recovery, checkout and confirmed states.
4. Audit remaining base/legacy CSS by computed style and usage; consolidate by surface. No broad replacements, no contract changes.
5. Test live testnet wallet and movement/production on physical devices with explicit user authorization. Report which actions were actually exercised.

Evidence before this checkpoint: [frontend #58](https://github.com/ntfound-dev/Growhaven/actions/runs/48282739689) passed. [browser #384](https://github.com/ntfound-dev/Growhaven/actions/runs/48282739657) had seven successful jobs and two failed Onyx jobs due to case-sensitive ownership copy. [frontend #59](https://github.com/ntfound-dev/Growhaven/actions/runs/48283731171) failed two obsolete loading-source assertions. The checkpoint updates these assertions and retains the recovery and ownership guards. Latest CI and production status must be checked again. Screenshot artifacts were not personally inspected during this source audit; no physical-device or live signing verification is claimed.

## G. Auto-sign security

Source: `app/chain/gameplay-session.mjs`, `world-wallet.mjs`, farm/village session dialogs, `app/ui/auto-sign-ui.mjs` (shared presentation) and `village-session-ui.css` (shared stylesheet). Default duration 10 minutes, budget 500000 ugnot (0.5 GNOT); grant and revoke fees separate. Grant is realm-wide (`vm/exec:<realm>`), not an on-chain per-function restriction. The application allowlist limits delegated production actions; do not imply that the on-chain grant is restricted to those functions. Marketplace and GROW remain outside the grant. Use disposable testnet wallets. A compromised key can transfer game assets and Coin. Consent must be explicit, visible and unchecked before a new grant. The shared Auto-sign dialog (Starter Farm, Farmer, Rancher, Chef, Craftsman and Village) has a maximum width of 320px; duration and spending limit share one compact row before consent. At 360×800, the approval panel targets at most 550px height with all five warnings and the enable action visible. All five warnings are visible before approval; only an active, resolved grant displays a countdown and collapsible permissions, with consent hidden until the next approval. Inactive, expired and unresolved states retain warnings and recovery feedback. Do not expand realm, duration, spending limit, allowlist, or transaction retries for UI reasons. Reload discards the local key but does not revoke the grant. Revoke in Adena; expiry alone is not evidence of confirmed revocation. An unresolved request blocks further writes; recovery must verify the original request before enabling play. Never auto-resubmit or replace manual approval with a styling workaround.

Civic Hall conversion uses two compact currency rows, a separately read Coin balance and pool reserve, and the existing fixed 1,000 Coin quote. Unknown values remain dashes; unavailable quotes disable conversion. The existing review and manual Adena confirmation are mandatory.

## Cinematic launcher

The owner approved a separate full-screen 3D main menu: midnight/slate, dark wood, ivory and antique gold, with no green UI panels or actions. Main menu uses existing art and shared mesh, vegetation and sky helpers, not the playable world or an image mockup. Desktop has left play actions, right announcements and a floating footer; mobile reflows the same content. The carousel is user-controlled with native scroll snap. Shared motion tokens (320ms reveal, 200ms exit, 220ms controls) and reduced-motion support apply. No automatic wallet request on the main menu. Account routes, callbacks and referrals retain the original single onboarding controller and blockchain gates. Global is the sole production server; other regions have no invented latency or availability. Official social URLs remain absent until supplied; credits appear only in Credits. Login/register share wallet ownership, not password accounts. The next design phase is the dedicated 3D character and profession stages.

Character creation now uses the shared game avatar rig, with an independently rendered stage, drag rotation, accessible rotation and zoom controls, and a static portrait fallback. The username mirrors the form draft without persisting it. Stage headings reflect confirmed profile milestones rather than inventing progression. Profession details are presentation only; V0.1.3 still requires first harvest and sale before permanent selection. The optional social dialog displays the canonical character name and GH ID, not a fake verified badge. Unsupported Adena verification remains explicit and non-blocking. Motion pauses when hidden and honors reduced motion.

The home refresh reuses actual public village geometry: layout, Market Hall, Civic Hall, livestock hall, Quest Board, fountain, paving and avatar rig. It is a read-only subset, not a full playable scene or separate copy of the buildings. Discover uses existing class/valley art and a symbolic token medallion; no claim that presale is open. The floating mobile dock uses illustrated game-style icons with a gold selection marker. The home language follows browser Indonesian/English with an override in Settings; onboarding and gameplay are not yet localized. X, Telegram and Discord controls open the community information until official URLs are supplied; GitHub links directly to the repository.

The entry flow now removes the regional selector from Home and places it before the existing authorized game-entry link. The public region is Global; other regions are informational until routing infrastructure exists. The Guide tab replaces Server. Login and registration share the actual Adena connection and select copy according to intent; the canonical character profile decides whether to resume or create. The wallet screen uses the existing cinematic village scene and a compact dark panel; subsequent character creation uses its existing rig. No extra wallet permissions or transactions are introduced. The server confirmation rechecks the active scope and existing entry availability. EN/ID covers home and basic account entry labels; contract feedback and the remainder of onboarding remain English.

Cookies & Privacy now has one permanent footer entry and one non-blocking notice in Home only. The existing storage acknowledgment key is preserved; the notice does not repeat after dismissal unless storage is cleared or the player explicitly resets it. Discover cards use landscape compositions built from existing valley, NFT land/tool and character artwork. The presale coin is symbolic, not an official token price or live sale. The cards retain native swipe, arrow controls and translated copy.

Discover compact revision: a single landscape image per card with live text over a dark left-side scrim. The presale chest and starter homestead use coherent rendered 3D compositions; Game Updates uses the actual village scene. No pasted NFT card or character portrait overlays. All three thumbnails are rendered once using the existing menu WebGL renderer, restored immediately, and disposed where independent. The existing valley image is the no-WebGL fallback. Cards target 158–172px height with real clickable text and native swipe.

Login audit: read-only resume remains supported, explicit Sign in / Create account intent is reconciled against the canonical profile (no duplicate character or new wallet creation). A wallet switch clears the previous profile and editable drafts, preserves the scoped transaction journal, and checks the newly connected wallet for unresolved requests. Creation submission requires a loaded uncreated profile. A failed profile read clears stale display; account mismatch requires reconnection. Region confirmation revalidates the live profile before navigating. OAuth callback copy describes the return rather than asserting an account is linked before server verification. No blockchain gates or Auto-sign changes.

Browser acceptance now covers a disconnected wallet entering the explicit registration tab, one user-approved connection request, read-only resume without repeated permission, and wallet disconnection on focus clearing the previous profile and game entry. Region confirmation remains read-only. Existing cancellation, starter, permanent profession and social assertions are retained.

Wallet entry controls start disabled in the HTML and are enabled only by the mounted onboarding controller. The lazy import exposes an accessible busy state until handlers are installed. Browser acceptance deliberately holds the controller download and verifies all three entry controls remain disabled, then tests registration and read-only resume as before.

Launcher maintenance: removed superseded light account theme declarations and obsolete Discover selectors rather than introducing another CSS override. The account-route check reads the current URL after callback cleanup, hidden account views stop background pending-receipt polling, and a wallet mismatch cannot be replaced by a successful profile-sync status. Character preview skips hidden draft rendering. Scoped transaction recovery records remain unchanged.

Returning players have a clear Continue adventure action, a compact character summary, and an optional connected-accounts panel. The fixed primary button is no longer trapped in the account reveal animation stacking context. Wallet verification displays checking, approval, verified, retry and ended states separately from provider availability. The social sheet opens at the top and has a close control and sticky Done action. Production social provider setup remains a deployment prerequisite; no provider link is simulated. English and Indonesian player-facing copy is available for this panel. Browser coverage exercises normal motion on mobile to catch obscured fixed controls.

Player identity verification separates challenge preparation, Adena signature waiting, and server confirmation. A 60-second signature wait is bounded even if the extension never resolves; the old extension popup must be closed before retrying. A late response after timeout is ignored and never submitted. If finish fails or confirmation is interrupted, the UI checks the existing scoped server session once, without resending proof or automatically opening Adena. No wallet transaction or permission is introduced.

Connected accounts uses one compact wallet status row, an indeterminate waiting indicator, and a single shared availability message. Provider rows only expose actionable buttons and meaningful linked status. Unavailable services are not repeated four times, and waiting for Adena never displays a redundant disabled verification button. The existing explicit approval, timeout and server-scoped verification remain unchanged. Visual changes are implemented in HTML/CSS/JavaScript, not generated mockup images.

Registration now shows a single optional invitation-code field. In the live V0.1.3 launcher it is disabled with a coming-soon message; normal character creation never submits a referral call. An incoming invite URL explicitly says the code cannot be applied while closed. The field activates only for an audited V0.1.5 release with `verifiedV015Release.referralRegistration === true`; release proof is not derived from a query parameter. The Quest Board remains the place to manage existing invitations and rankings. No contract deployment or mutation is performed.
