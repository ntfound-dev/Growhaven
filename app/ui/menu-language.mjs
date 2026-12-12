// Launcher-only localization. English is the fallback, never change chain data.
export const menuStrings=Object.freeze({
 "home": [
  "Home",
  "Beranda"
 ],
 "presale": [
  "Presale",
  "Presale"
 ],
 "server": [
  "Server",
  "Server"
 ],
 "account": [
  "Account",
  "Akun"
 ],
 "language": [
  "Language",
  "Bahasa"
 ],
 "auto": [
  "Browser language",
  "Bahasa browser"
 ],
 "nav": [
  "Main navigation",
  "Navigasi utama"
 ],
 "copy0": [
  "A world to call home",
  "Dunia tempatmu pulang"
 ],
 "copy1": [
  "Begin your adventure.",
  "Mulai petualanganmu."
 ],
 "copy2": [
  "Grow a homestead, master a trade, and discover a village shaped by its people.",
  "Bangun rumah, kuasai profesi, dan jelajahi desa bersama para pemain."
 ],
 "copy3": [
  "Play Growhaven",
  "Main Growhaven"
 ],
 "copy4": [
  "Explore the village",
  "Jelajahi desa"
 ],
 "copy5": [
  "Discover",
  "Jelajahi"
 ],
 "copy6": [
  "Coming soon",
  "Segera hadir"
 ],
 "copy7": [
  "GROW Presale",
  "Presale GROW"
 ],
 "copy8": [
  "Meet the token at the heart of Growhaven.",
  "Kenali token di dunia Growhaven."
 ],
 "copy9": [
  "View details",
  "Lihat detail"
 ],
 "copy10": [
  "Your first home",
  "Rumah pertamamu"
 ],
 "copy11": [
  "Starter packs",
  "Paket pemula"
 ],
 "copy12": [
  "Begin with a free homestead and supplies.",
  "Mulai dengan lahan dan persediaan gratis."
 ],
 "copy13": [
  "Start your journey",
  "Mulai perjalanan"
 ],
 "copy14": [
  "The village awaits",
  "Desa menantimu"
 ],
 "copy15": [
  "Game updates",
  "Pembaruan game"
 ],
 "copy16": [
  "Discover the latest changes and adventures.",
  "Temukan perubahan dan petualangan terbaru."
 ],
 "copy17": [
  "Release notes",
  "Catatan rilis"
 ],
 "copy18": [
  "Privacy",
  "Privasi"
 ],
 "copy19": [
  "Credits",
  "Kredit"
 ],
 "copy20": [
  "Choose your server",
  "Pilih server"
 ],
 "copy21": [
  "Multiplayer uses one shared world on Onyx. Regional servers are not active yet.",
  "Multiplayer menggunakan satu dunia bersama di Onyx. Server regional belum aktif."
 ],
 "copy22": [
  "Current server",
  "Server saat ini"
 ],
 "copy23": [
  "Not available",
  "Belum tersedia"
 ],
 "copy24": [
  "Done",
  "Selesai"
 ],
 "copy25": [
  "The presale is not open. Sale terms and purchase access will appear here when officially available.",
  "Presale belum dibuka. Ketentuan dan akses pembelian akan muncul setelah resmi tersedia."
 ],
 "copy26": [
  "Back to home",
  "Kembali ke beranda"
 ],
 "copy27": [
  "Settings",
  "Pengaturan"
 ],
 "copy28": [
  "Reduce menu motion",
  "Kurangi animasi menu"
 ],
 "copy29": [
  "Pause the camera animation and keep transitions short.",
  "Jeda animasi kamera dan persingkat transisi."
 ],
 "copy30": [
  "Field guide",
  "Panduan bermain"
 ],
 "copy31": [
  "Wallet help",
  "Bantuan wallet"
 ],
 "copy32": [
  "Growhaven community",
  "Komunitas Growhaven"
 ],
 "copy33": [
  "Follow the official repository for releases. Other official social links will appear here once published.",
  "Ikuti repository resmi untuk pembaruan. Tautan sosial resmi lainnya akan muncul setelah dipublikasikan."
 ],
 "copy34": [
  "Growhaven on GitHub",
  "Growhaven di GitHub"
 ],
 "copy35": [
  "Growhaven is developed by DXJ Labs.",
  "Growhaven dikembangkan oleh DXJ Labs."
 ],
 "copy36": [
  "Source-available license",
  "Lisensi kode sumber"
 ],
 "discoverAria": [
  "Discover Growhaven",
  "Jelajahi Growhaven"
 ],
 "previousAria": [
  "Previous announcement",
  "Pengumuman sebelumnya"
 ],
 "nextAria": [
  "Next announcement",
  "Pengumuman berikutnya"
 ],
 "carouselAria": [
  "Announcements, swipe to browse",
  "Pengumuman, geser untuk menjelajahi"
 ],
 "positionAria": [
  "Announcement position",
  "Posisi pengumuman"
 ],
 "mainAria": [
  "Growhaven main menu",
  "Menu utama Growhaven"
 ]
});
export function menuLanguage(preference,language){return preference==="en"||preference==="id"?preference:/^id(?:-|$)/i.test(language??"")?"id":"en";}
export function mountMenuLanguage(doc=document){
 const select=doc.getElementById("menu-language");let pref="auto";try{const v=localStorage.getItem("growhaven-menu-language");if(["en","id","auto"].includes(v))pref=v;}catch{/* storage blocked */}
 select.value=pref;
 function render(){const lang=menuLanguage(pref,navigator.language),i=lang==="id"?1:0;
  for(const node of doc.querySelectorAll("[data-menu-text]")){const entry=menuStrings[node.dataset.menuText];if(entry)node.textContent=entry[i];}
  for(const node of doc.querySelectorAll("[data-menu-aria]")){const entry=menuStrings[node.dataset.menuAria];if(entry)node.setAttribute("aria-label",entry[i]);}
  for(const node of doc.querySelectorAll(".menu-social")){const name=node.textContent.trim();node.setAttribute("aria-label",name+(i?" — tautan resmi belum dipublikasikan":" — official link not published"));}
  doc.getElementById("main-menu").lang=lang;for(const dialog of doc.querySelectorAll(".menu-dialog"))dialog.lang=lang;
 }
 select.addEventListener("change",()=>{pref=select.value;try{localStorage.setItem("growhaven-menu-language",pref);}catch{/* storage blocked */}render();});window.addEventListener("languagechange",render);render();
}
