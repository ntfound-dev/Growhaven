import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../gno3d/play.html",import.meta.url),"utf8");
const css=readFileSync(new URL("../gno3d/style.css",import.meta.url),"utf8");
test("shared valley HUD preserves live and local controls without duplicate IDs",()=>{
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length);
 for(const id of ["coins","seeds","harvest","quest","chain-mode-label","chain-switch","chain-world-panel","chain-check","chain-summary","chain-review-link","chain-hash","chain-claim","chain-refresh","world-open-panel","basket-toggle","carry-count","nature-count","poultry-count","meal-status","water-count","water-meter","build-toggle","build-panel","action","pad","knob"])assert.ok(ids.includes(id),id);
 assert.match(html,/<details class="farm-satchel">/);
 assert.match(html,/<details id="chain-world-panel"[^>]* hidden>/);
 assert.match(css,/\.onyx-world \.valley-tools\{display:none\}/);
 assert.match(css,/\.valley-hud \.chain-world-panel\{position:static/);
 for(const id of ["coins","seeds","harvest"])assert.ok(html.includes('<b id="'+id+'">—</b>'));
});

test("World Full wallet is an opt-in compact disclosure with a primary recovery shortcut",()=>{const game=readFileSync(new URL("../gno3d/game.mjs",import.meta.url),"utf8");assert.match(html,/id="full-hud-action"[^>]*hidden disabled/);assert.match(game,/\.open=!fullMode/);assert.match(game,/s\.pending\?\.state==="request"\)\{clearInput\(\)/);assert.match(game,/full-recovery-dialog"\)\.showModal\(\)/);assert.match(css,/\.full-world \.valley-hud \.chain-world-panel:not\(\[open\]\)/);});

test("Full toast stays in the top HUD and unavailable interaction does not occupy the scene",()=>{const game=readFileSync(new URL("../gno3d/game.mjs",import.meta.url),"utf8");assert.match(game,/\.append\(\$\("notice"\)\)/);assert.match(game,/\$\("actions"\)\.hidden=!a/);assert.match(css,/\.full-world \.valley-hud #notice\{position:static/);assert.match(html,/id="full-recovery-confirm"/);});

test("Basket crop geometry receives a numeric radius and explicit color",()=>{const game=readFileSync(new URL("../gno3d/game.mjs",import.meta.url),"utf8");assert.ok(game.includes("ball(basket,(i%3-1)*.15,.34+Math.floor(i/3)*.065,-.04,.085,CROPS[id].color)"));});

test("Gameplay HUD uses themed green controls and suppresses empty seed selection",()=>{
 const player=readFileSync(new URL("../gno3d/assets/player-ui.css",import.meta.url),"utf8");
 const palette=readFileSync(new URL("../gno3d/assets/palette.css",import.meta.url),"utf8");
 const graphics=readFileSync(new URL("../gno3d/assets/graphics.mjs",import.meta.url),"utf8");
 const game=readFileSync(new URL("../gno3d/game.mjs",import.meta.url),"utf8");
 assert.match(palette,/--hud-control: #304b3b/);
 assert.match(player,/#full-hud-action\{background:var\(--hud-action\)/);
 assert.match(css,/#commercial-seed\{appearance:none;color-scheme:dark/);
 assert.match(graphics,/data-quality="auto"/);
 assert.doesNotMatch(graphics,/<select/);
 assert.match(player,/#commercial-seed,\.full-world #field-seed-trigger\[hidden\]/);
 assert.match(game,/if\(first\)\{/);
 assert.match(game,/fieldRefillAvailable\(s,bed,now\)/);
});
