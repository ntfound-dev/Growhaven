# Privacy and browser storage

Growhaven is developed by DXJ Labs. This notice describes the current application, not the independent policies of its hosting, wallet or blockchain providers.

## Browser storage

- Local storage supports graphics preferences and local game saves where local play is available. A separate key remembers acknowledgment of this notice.
- Session storage supports wallet/account hints, gameplay presentation and pending transaction recovery. It is not a substitute for wallet authentication or on-chain state.
- The current game code does not install advertising or analytics cookies. The notice is an acknowledgment, not consent to optional tracking. No tracking SDK is added by this feature.
- Auto-sign uses the existing wallet and session security model. The privacy notice never reads private keys or clears session data.

The launcher provides **Privacy & storage** to reopen the notice. Browser settings can clear or block site storage, but do not clear it during an unresolved wallet request; review the original transaction in Adena first. Clearing storage does not undo on-chain actions or revoke an auto-sign grant.

## Cache and networking

Public HTML, styles, JavaScript and images may be retained in the HTTP cache, with mandatory revalidation before reuse. Local static serving supports ETags and conditional 304 responses. Production static delivery uses Vercel's HTTP cache behavior. No service worker or offline ledger is introduced. A new deployment must be checked rather than serving indefinitely cached module URLs.

The presence API sends no-store. Optional shared presence uses a short-lived visitor token and position/appearance information; rate-limiting and estate permission checks are performed by the server. See [multiplayer](teknis/multiplayer.md).

Adena is an independent wallet provider. Onyx transactions and public chain records, including addresses and recorded game activity, are publicly accessible. Hosting and RPC providers may process network request metadata under their own policies. The application cannot erase public blockchain history.

Questions: contact DXJ Labs via the [official repository](https://github.com/ntfound-dev/Growhaven).
