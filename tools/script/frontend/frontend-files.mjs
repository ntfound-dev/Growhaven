// Public files keep their source-relative URL in development and production.
export function isFrontendFile(path) {
 if (path === "app/assets/nft/catalog.json" || path === "app/assets/three-license.txt") return true;
 return /^(?:app\/[\w-]+\.html|app\/(?:pages|village|market|player|world|ui|chain)\/[\w-]+\.mjs|app\/professions\/(?:farmer|rancher|chef|craftsman)\/[\w-]+\.mjs|app\/styles\/[\w-]+\.css|app\/assets\/[\w-]+\.(?:mjs|svg|webp)|app\/assets\/nft\/[\w-]+\.svg)$/.test(path);
}
