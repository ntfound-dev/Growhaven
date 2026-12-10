import {cp, mkdir, readdir, rm, readFile, writeFile} from "node:fs/promises";
import {publicReleaseHtml} from "./public-release.mjs";
const legacyRegression=process.argv.includes("--legacy-regression");
const v012Regression=process.argv.includes("--v012-regression");
if((legacyRegression||v012Regression)&&process.env.VERCEL)throw Error("Legacy regression build cannot be deployed on Vercel");
import {resolve, dirname} from "node:path";
import {build} from "esbuild";
import {isFrontendFile} from "./frontend-files.mjs";

const root = resolve(import.meta.dirname, "..");
const output = resolve(root, "dist");
await rm(output, {recursive:true, force:true});
const files = ["index.html"];
for (const dir of ["gno3d", "gno3d/chain", "gno3d/assets", "gno3d/assets/nft"]) {
 for (const entry of await readdir(resolve(root, dir), {withFileTypes:true})) {
  const path = dir + "/" + entry.name;
  if (entry.isFile() && isFrontendFile(path)) files.push(path);
 }
}
for (const path of files) {
 const target = resolve(output, path);
 await mkdir(dirname(target), {recursive:true});
 if(!legacyRegression&&path.endsWith(".html"))await writeFile(target,publicReleaseHtml(path,await readFile(resolve(root,path),"utf8"),{version:v012Regression?"v012":"v013"}));
 else await cp(resolve(root, path), target);
}
await build({
 absWorkingDir:root, entryPoints:["gno3d/chain/gameplay-sdk-entry.mjs"],
 bundle:true, format:"esm", platform:"browser", target:"es2022",
 inject:["gno3d/chain/gameplay-buffer-shim.mjs"],
 alias:{crypto:"./gno3d/chain/gameplay-crypto-shim.mjs"},
 outfile:resolve(output, "gno3d/assets/gameplay-sdk.mjs")
});
