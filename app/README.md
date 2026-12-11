# Growhaven app

Three.js frontend for local play and Onyx. Run `npm ci` and `npm run dev` from the repository root.

## Source layout

```text
app/
├── assets/       Visual assets and shared game components
├── chain/        Wallet, RPC and contract adapters
├── index.html    Game entry
├── play.html     Farm and ranch
└── village.html  Village and profession workspaces
```

Scene modules, styles and UI controllers remain alongside their entry points. Smart contracts live in [contracts/gno](../contracts/gno/README.md).

[Gameplay guide](../docs/growhaven-3d.md) · [Frontend](../docs/teknis/frontend.md) · [Release status](../docs/teknis/current-status.md)
