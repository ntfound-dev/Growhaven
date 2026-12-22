// Read and presentation compatibility only. Never authorize a legacy signer here.
import {WORLD_FULL_REALM,WORLD_V012_REALM,WORLD_V013_REALM} from "./gno-rpc.mjs";
import {WORLD_V015_REALM} from "./onboarding-v015.mjs";
export const isModernSceneRealm=realm=>realm==="stellar"||realm===WORLD_V013_REALM||realm===WORLD_V015_REALM;
export const isStarterSceneRealm=realm=>realm===WORLD_V012_REALM||isModernSceneRealm(realm);
export const isFullSceneRealm=realm=>realm===WORLD_FULL_REALM||isStarterSceneRealm(realm);
