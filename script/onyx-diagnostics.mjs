import fs from "node:fs";
import {pathToFileURL} from "node:url";

// Emit only fixed labels and numeric fields. Never copy raw signer output, paths,
// arbitrary error messages, key material or environment values to CI.
export function diagnostics(mode, raw) {
  const out = [];
  if (mode === "balance") {
    const data = raw.split(/\r?\n/).find(line => /^\s*data:\s*/i.test(line)) ?? "";
    const payload = data.replace(/^\s*data:\s*/i, "").trim();
    const plain = payload.match(/^"?([0-9]{1,30})ugnot"?$/);
    if (plain) out.push("Public wallet balance: " + plain[1] + "ugnot");
    else {
      try {
        const parsed = JSON.parse(payload);
        const values = Array.isArray(parsed) ? parsed : [parsed];
        const n = values.find(x => x?.denom === "ugnot" && /^[0-9]{1,30}$/.test(String(x.amount)));
        if (n) out.push("Public wallet balance: " + n.amount + "ugnot");
        else out.push("Public balance format not recognized; query wallet separately.");
      } catch { out.push("Public balance format not recognized; query wallet separately."); }
    }
    return out;
  }
  for (const [label, re] of [
    ["Gas wanted", /\bGAS WANTED:\s*([0-9]{1,18})\b/i],
    ["Gas used", /\bGAS USED:\s*([0-9]{1,18})\b/i],
    ["Estimated gas", /\bestimated gas usage:\s*([0-9]{1,18})\b/i],
    ["Suggested gas", /\bsuggested[^:\r\n]{0,40}:\s*([0-9]{1,18})\b/i],
    ["Estimated gas fee (ugnot)", /\bgas fee:\s*([0-9]{1,30})ugnot\b/i],
    ["Storage deposit (ugnot)", /\bSTORAGE FEE:\s*([0-9]{1,30})ugnot\b/i],
    ["Total cost (ugnot)", /\bTOTAL TX COST:\s*([0-9]{1,30})ugnot\b/i],
    ["Required fee (ugnot)", /\brequired:\s*([0-9]{1,30})ugnot\b/i],
  ]) {
    const m=raw.match(re);if(m)out.push(label+": "+m[1]);
  }
  if (mode === "failure") {
    if (/out of gas|gas limit exceeded|gas wanted.*(?:too high|exceeds)/i.test(raw)) out.push("Cause: gas execution or network gas limit.");
    else if (/insufficient fees|fee too low|minimum gas price|gas price too low/i.test(raw)) out.push("Cause: minimum gas fee not met.");
    else if (/(?:insufficient funds|insufficient balance|not enough (?:funds|coins|balance)|insufficient coins)/i.test(raw)) out.push("Cause: insufficient spendable testnet funds.");
    else if (/max[ _-]?deposit|deposit.*(?:exceed|limit|cap|insufficient)|(?:exceed|insufficient).*deposit/i.test(raw)) out.push("Cause: storage deposit ceiling or deposit funding.");
    else if (/contributor license|\bCLA\b/i.test(raw)) out.push("Cause: contributor license requirement.");
    else out.push("Cause: unclassified CLI or network failure; inspect pinned CLI error handling.");
  }
  if (!out.length) out.push("No recognized numeric estimates in CLI output.");
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode,path]=process.argv.slice(2);
  if (!["balance","success","failure"].includes(mode)||!path) process.exit(2);
  for(const line of diagnostics(mode,fs.readFileSync(path,"utf8"))) console.log(line);
}
