/** Base Sepolia only until the Reactive Omni hackathon implementation is audited. */
export const CHAIN = Object.freeze({
  chainId: '0x14a34',
  chainIdDecimal: 84532,
  chainName: 'Base Sepolia',
  rpcUrls: ['https://sepolia.base.org'],
  blockExplorerUrls: ['https://sepolia.basescan.org'],
  nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
});
// Optional: replace with your deployed GrowhavenGame.sol address (must be Base Sepolia).
// Players may also configure an address via Settings on their device.
export const DEFAULT_GAME_ADDRESS = '';
export const LAND_PLOTS_VISIBLE = 12;
