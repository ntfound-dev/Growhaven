import {readdirSync, readFileSync, existsSync} from "node:fs";
import {join, dirname, resolve, relative, sep} from "node:path";
import {spawnSync} from "node:child_process";
import {isFrontendFile} from "./frontend-files.mjs";

const root = resolve(import.meta.dirname, "../../..");
function files(dir) {
 return readdirSync(join(root, dir), {withFileTypes:true}).flatMap(entry => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? files(path) : entry.isFile() ? [path] : [];
 });
}
const frontend = files("app");
const modules = ["app", "api", "server", "tools/script", "tools/release", "tools/tests/frontend/browser"].flatMap(files).filter(path => path.endsWith(".mjs")).sort();
for (const path of modules) {
 const result = spawnSync(process.execPath, ["--check", path], {cwd:root, stdio:"inherit"});
 if (result.error) throw result.error;
 if (result.status !== 0) process.exit(result.status ?? 1);
}
const generated = new Set(["app/assets/gameplay-sdk.mjs","app/assets/appkit-wallet.mjs","app/assets/stellar-wallet.mjs"]);
const imports = new Map(frontend.filter(path=>path.endsWith(".mjs")).map(path=>[path.split(sep).join("/"),new Set()]));
function verifyReference(source, specifier, dependency=false) {
 const path = relative(root, resolve(root, dirname(source), specifier.split(/[?#]/,1)[0])).split(sep).join("/");
 if (!isFrontendFile(path) || (!generated.has(path) && !existsSync(join(root,path)))) {
  throw new Error(source + ": invalid frontend reference " + specifier + " -> " + path);
 }
 if(dependency && imports.has(path)) imports.get(source.split(sep).join("/")).add(path);
}
for (const path of frontend) {
 if (!isFrontendFile(path)) {
  if (path.endsWith(".md")) continue;
  throw new Error("Unpublished frontend file: " + path);
 }
 const source = readFileSync(join(root,path),"utf8");
 const patterns = path.endsWith(".mjs")
  ? [/\b(?:from\s*|import\s*(?:\(\s*)?|new\s+URL\(\s*)["'](\.{1,2}\/[^"'\r\n]+)["']/g]
  : path.endsWith(".html")
   ? [/(?:src|href)=["'](\.\/[^"']+\.(?:mjs|css|svg|webp)(?:\?[^"']*)?)["']/g]
   : path.endsWith(".css")
    ? [/url\(\s*["']?(\.{1,2}\/[^"')\s]+)/g]
    : [];
 for (const pattern of patterns) for (const match of source.matchAll(pattern)) verifyReference(path,match[1],path.endsWith(".mjs")&&!match[0].startsWith("new "));
}
const visited=new Set(),active=new Set(),stack=[];
function visit(path){
 if(active.has(path))throw new Error("Circular frontend imports: "+[...stack.slice(stack.indexOf(path)),path].join(" -> "));
 if(visited.has(path))return;
 active.add(path);stack.push(path);
 for(const dependency of imports.get(path))visit(dependency);
 stack.pop();active.delete(path);visited.add(path);
}
for(const path of imports.keys())visit(path);
console.log("Frontend import graph: "+imports.size+" modules; no cycles.");
console.log("Checked " + modules.length + " JavaScript modules and frontend references.");
