# Character and starter

| Source | Responsibility |
| --- | --- |
| character.gno | Character profile, identity and registration |
| starter.gno | Starter claim, land/property ownership and initial production eligibility |

The [V012 builder](../../../../script/prepare-v012-release.py) introduces these source modules; later builders retain and adapt them. V015 changes the profession and starter rules during assembly, so this source alone is not the complete V015 ABI.

The onboarding flow must read the character and profession state before allowing a claim. A confirmed starter cannot be claimed again. Do not infer ownership from scene decorations or create a second local inventory.

[Module index](../README.md) · [Contract reference](../../../../docs/technical/gno/contracts.md)
