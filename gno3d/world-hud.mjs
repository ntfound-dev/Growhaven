import {worldBag} from "./chain/world-farm.mjs";

export function farmHudInventory(session, fullMode) {
 const display = fullMode ? session?.displayProfile : null;
 const shown = (session?.pending ? display?.snapshot : null)
  ?? session?.snapshot ?? display?.snapshot;
 const bag = fullMode
  ? worldBag((session?.pending ? display : session?.profile) ?? display)
  : null;
 return {shown, bag};
}

export function installFarmShortcuts(doc, openBag) {
 const bag = doc.querySelector(".valley-hud .stats");
 bag.setAttribute("role", "button");
 bag.tabIndex = 0;
 bag.setAttribute("aria-label", "Open shared bag");
 bag.addEventListener("click", openBag);
 bag.addEventListener("keydown", event => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  event.stopPropagation();
  openBag();
 });
 const objective = doc.querySelector(".valley-status .quest");
 doc.querySelector(".journal-header").after(objective);
 doc.getElementById("chain-world-panel").append(doc.getElementById("chain-switch"));
}
