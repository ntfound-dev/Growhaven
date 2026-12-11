import {readdirSync, readFileSync, existsSync} from "node:fs";
import {join, dirname, resolve, relative, sep} from "node:path";
import {spawnSync} from "node:child_process";
import {isFrontendFile} from "./frontend-files.mjs";

const root = resolve(import.meta.dirname, "..");
function files(dir) {
 return readdirSync(join(root, dir), {withFileTypes:true}).flatMap(entry => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? files(path) : entry.isFile() ? [path] : [];
 });
}
const frontend = files("app");
const modules = ["app", "api", "server", "script", "release-tools"].flatMap(files).filter(path => path.endsWith(".mjs")).sort();
for (const path of modules) {
 const result = spawnSync(process.execPath, ["--check", path], {cwd:root, stdio:"inherit"});
 if (result.error) throw result.error;
 if (result.status !== 0) process.exit(result.status ?? 1);
}
const generated = "app/assets/gameplay-sdk.mjs";
function verifyReference(source, specifier) {
 const path = relative(root, resolve(root, dirname(source), specifier.split(/[?#]/,1)[0])).split(sep).join("/");
 if (!isFrontendFile(path) || (path !== generated && !existsSync(join(root,path)))) {
  throw new Error(source + ": invalid frontend reference " + specifier + " -> " + path);
 }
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
 for (const pattern of patterns) for (const match of source.matchAll(pattern)) verifyReference(path,match[1]);
}
console.log("Checked " + modules.length + " JavaScript modules and frontend references.");
