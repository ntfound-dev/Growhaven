import assert from "node:assert/strict";
import test from "node:test";
import {isFrontendFile} from "../script/frontend-files.mjs";

test("published paths cover the game and omit development files", () => {
 for (const path of ["index.html", "gno3d/play.html", "gno3d/village.html",
  "gno3d/assets/gameplay-sdk.mjs", "gno3d/assets/nft/catalog.json", "gno3d/chain/world-wallet.mjs"]) {
  assert.equal(isFrontendFile(path), true, path);
 }
 for (const path of ["package.json", ".git/config", "docs/current-status.md", "tests/foo.mjs",
  "api/village-presence.mjs", "contracts/gno/world/world.gno", "contracts/gno/legacy/realm-v3/world.gno",
  "gno3d/assets/../../script/serve.mjs", "gno3d/assets/notes.md"]) {
  assert.equal(isFrontendFile(path), false, path);
 }
});
