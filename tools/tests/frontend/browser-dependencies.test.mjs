import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {readThreeModule} from "./browser/three-module.mjs";

test("browser suites resolve the installed Three.js ESM module from tools",async()=>{
 const source=await readThreeModule();
 assert.ok(source.length>100000,"Three.js module must not be empty");
 assert.deepEqual(source,await readFile(new URL(import.meta.resolve("three"))));
 assert.match(source.toString("utf8"),/export \{/);
});
