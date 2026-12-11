import {readFile} from "node:fs/promises";

// Resolve the installed browser ESM package independently of the test directory depth.
export function readThreeModule(){return readFile(new URL(import.meta.resolve("three")));}
