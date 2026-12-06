// Public files keep their source-relative URL in development and production.
export function isFrontendFile(path) {
 if (path === "index.html" || path === "gno3d/assets/nft/catalog.json") return true;
 return /^(?:gno3d\/[\w-]+\.(?:html|mjs|css)|gno3d\/chain\/[\w-]+\.mjs|gno3d\/assets\/[\w-]+\.(?:css|mjs|svg|webp)|gno3d\/assets\/nft\/[\w-]+\.svg)$/.test(path);
}
