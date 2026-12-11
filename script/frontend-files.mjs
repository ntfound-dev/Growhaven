// Public files keep their source-relative URL in development and production.
export function isFrontendFile(path) {
 if (path === "index.html" || path === "app/assets/nft/catalog.json") return true;
 return /^(?:app\/[\w-]+\.(?:html|mjs|css)|app\/chain\/[\w-]+\.mjs|app\/assets\/[\w-]+\.(?:css|mjs|svg|webp)|app\/assets\/nft\/[\w-]+\.svg)$/.test(path);
}
