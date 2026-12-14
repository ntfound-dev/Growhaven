# Developer tutorials

Start with the [integration guide](../integration.md) for network selection, wallet connection, RPC transport, identity, receipt recovery and delegated signing. These task-oriented tutorials extend it rather than defining another SDK.

| Tutorial | Outcome |
|---|---|
| [Read a player dashboard](read-dashboard.md) | Scoped queries, exact token units, ranking and referral pagination |
| [Run a profession workflow](profession-workflows.md) | Explicit production actions and separate settlement |
| [Settle a GROW purchase](grow-purchase.md) | Quote, exact allowance, manual signing, receipt and reconciliation |
| [Verify a local integration](verify-integration.md) | Test layers, failure cases and release gates |

All JavaScript examples use repository ES modules, with imports relative to a module in the app root. They are source-reviewed, not a published SDK or live execution proof. The configured public route is V013; V016 remains a candidate. Use disposable local fixtures for economic tests. Do not enable a disabled route, bypass wallet confirmation, or infer a deployment from documentation.

[API reference](../api/README.md) · [Release status](../current-status.md) · [Security](../security.md)

Source baseline: [commit f753d31](https://github.com/ntfound-dev/Growhaven/tree/f753d31d32811651d0c48fc33b1f5dc94d62afa5).
