# Realm draft

The namespace in gnomod.toml is provisional. Change it to a registered namespace or your own g1 address before deployment. From this folder run `gno fmt ./...`, `gno lint ./...`, and `gno test ./...` with the current Gno toolchain. This draft is not compiled, audited, or deployed; verify time semantics, storage cost, caller isolation and failed actions on a local node before publishing. No native coins are accepted or paid. Browser and realm states are not yet connected.

Functions: Claim, Plant, Water, Harvest, BuySeed, SellWheat. Read-only Balance returns coin,seeds,wheat; PlotReady returns unix seconds; PlotWatered returns bool. Use gnoweb Actions to test the deployed realm, then connect the 3D client.
