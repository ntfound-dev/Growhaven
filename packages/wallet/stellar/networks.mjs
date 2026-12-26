// Protocol 30 V0.1.6: fresh Testnet world with TokenTreasury GROW, reviewer, and public Auto-sign.
// Previous Testnet progress does not migrate. Conversion and paid packs stay closed.
export const STELLAR_TESTNET = Object.freeze({
  rpcUrl:'https://soroban-testnet.stellar.org',
  networkPassphrase:'Test SDF Network ; September 2015',
  contracts:Object.freeze({
    world:'CDC2YBMRZXTPPHF4MAVF6FAVXFPGBIJLG23Z3VKOGY6AIXMNUA46JJA6',
    rules:'CCSMSHHVTQIL64O3ENLVUZPBBCJHJWKJEC2CZF3O4INI3QEJKZS4RYZR',
    ranking:'CC4SV32K3CJQVMP6NEUT5ISSEVLQIC4JGDHJME45EI5OVIFAWBRJMZIN',
    settlement:'CBLPL7VGIGLRTIF2DJBNEXMFBI5VGC5VUSZK6RRSY265BUS6F47DARSM',
    commerce:'CC5F73JNPWEQUD64XF24J5PLN5PKEPMPBXOOP7BRBJ7PQVMNL6333BVF',
    grow:'CBVOES6WGLAESPZU3LISCI2PO7U5PWEBNPZBFGPVVNYIKSYY5ZTQLKFM'
  }),
  treasury:'GCUKOHOMXAK4UJYRWZ6JDNIPJN2SL4R6SLHCD7NFHWUTRR7Y464CFBHB',
  settlementEnabled:true,
  reviewEnabled:true,
  autoSignPublic:true,
  session:Object.freeze({
    policy:'CDSCRMGOAIXJXYFUXQ4E5LXKXAPXEFTJECKL4KNCXHRGHZYBGHJRPX6B',
    verifier:'CDADWF46NFV5SRKR4IDZ7FXXD3UFFSJOOTEV53GSLRW3UZZEGGATSZDH',
    accountWasmHash:'119081bd374e84d8ee378390dd6b682a6587b8f1b8fa980d5b64093edbf41f76'
  })
});
