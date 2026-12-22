# Growhaven • fix/shared-growhaven

Playwright Chromium, initial camera, 800 CSS px height, DPR 0.5, touch at 390. Simulated wallet profiles, throttled frames, live animation timing. RMSE is normalized, not a pass threshold. See scenes.txt and recheck.txt for loaded modules. The recheck covers mobile Farmer and Chef after adding the property gate. Farmer/Rancher load app/pages/game.mjs, Chef/Craftsman load app/pages/village.mjs. The matched profiles use gameplayProfile on both networks to isolate rendering.

|Role|Width|Gno|Stellar|RMSE|
|---|---:|---|---|---:|
|Farmer|1280|[Gno](gno-Farmer-1280.png)|[Stellar](stellar-Farmer-1280.png)|0.0251216|
|Farmer|390|[Gno](gno-Farmer-390.png)|[Stellar](stellar-Farmer-390.png)|0.0169639|
|Rancher|1280|[Gno](gno-Rancher-1280.png)|[Stellar](stellar-Rancher-1280.png)|0.0688567|
|Rancher|390|[Gno](gno-Rancher-390.png)|[Stellar](stellar-Rancher-390.png)|0.0393981|
|Chef|1280|[Gno](gno-Chef-1280.png)|[Stellar](stellar-Chef-1280.png)|0.008887|
|Chef|390|[Gno](gno-Chef-390.png)|[Stellar](stellar-Chef-390.png)|0.00914994|
|Craftsman|1280|[Gno](gno-Craftsman-1280.png)|[Stellar](stellar-Craftsman-1280.png)|0.0197443|
|Craftsman|390|[Gno](gno-Craftsman-390.png)|[Stellar](stellar-Craftsman-390.png)|0.00815978|

Earlier visitor captures from the preceding patch (before = original Gno at d760f5e5). These do not establish a pre-change registered-player baseline.

|Village|Before|Gno|Stellar|
|---|---|---|---|
|Desktop|[Before](before1280-v013.png)|[Gno](after1280-v013.png)|[Stellar](stellar1280-v013.png)|
|Mobile|[Before](before390-v013.png)|[Gno](after390-v013.png)|[Stellar](stellar390-v013.png)|

Run node tools/tests/wallet/shared-scenes.mjs against the Stellar build served at BASE_URL (default http://127.0.0.1:4190). Set CHROMIUM_PATH for system Chromium. onboarding.txt and actions.txt use simulated wallet responses. The command tests also reject missing property, incomplete or inconsistent starter and wrong profession. contract-instances.txt and market-read.txt are earlier live read-only RPC checks. No signed testnet writes, active Smart Account grant or fee settlement verified. Batch actions and full wardrobe/quest coverage remain incomplete.
