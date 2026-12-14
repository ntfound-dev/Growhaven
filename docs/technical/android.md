# Android architecture (proposal)

This is a future design, not an implemented APK, store approval or audited wallet. The current build uses Node, Three.js and dist/app; the repository baseline has no Capacitor dependencies.

## Proposed components

```mermaid
flowchart TD
  A[Android app - Capacitor] --> B[Bundled web assets]
  B --> C[Shared Three.js client]
  C --> D[Wallet interface]
  D --> E[Proposed native encrypted key vault]
  D --> F[Gno RPC]
  C --> G[HTTPS backend]
  G --> H[Redis]
```

Keep game contracts and economic rules shared with the web client. Do not add a second balance ledger or trust local rewards. Preserve Adena for supported web browsers; embedded signing is a distinct adapter.

## Implementation gates

| Area | Required work |
| --- | --- |
| Build | Review dist/app entry point, relative paths, Android wrapper, Gradle and signed release artifacts |
| Wallet | User-approved creation/import and recovery; vetted Gno key derivation and signing; no seed sent to server |
| Key protection | Encrypt wallet material with platform-protected keys; verify hardware availability, backup/recovery and lock behavior |
| Transaction approval | Show chain, realm, function, amount and recipient; manual authorization for sensitive payments |
| Backend transport | Current HTTP routes require exact HTTPS origins; native WebView origin needs a deliberately reviewed transport/auth design, not disabling origin checks |
| Asset delivery | Measure GLB/textures, memory, draw calls and battery; use bounded caching, disposal and optional asset streaming only if justified |
| CI | Separate Android build and device tests; debug APK is not a production release |
| Distribution | Review current Google Play billing, digital assets, wallet and disclosure policies before store release |

## Acceptance criteria

Test on physical low/mid-range Android devices: cold start, scene transitions, background/resume, memory pressure, touch controls, offline read errors and pending receipt recovery. Verify wallet creation/recovery, wrong chain, rejected approval, malicious origin and secret leakage. No real-value launch until independent wallet review and signed build integrity verification. Mainnet integration is a separate gate.

Official design references: [Capacitor](https://capacitorjs.com/docs/android), [Android Keystore](https://developer.android.com/privacy-and-security/keystore), [Google Play policy](https://play.google.com/about/developer-content-policy/). These links are reference material, not evidence of compliance.
