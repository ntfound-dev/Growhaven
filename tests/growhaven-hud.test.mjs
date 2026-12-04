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
