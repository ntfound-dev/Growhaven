// Protocol 30: verified deployment CI 50720407858; signed trade CI 50721128463.
// Fresh world: previous Testnet progress does not migrate.
// Never use the predicted TGROW address from the disposable deployment manifest.
export const STELLAR_TESTNET = Object.freeze({
  rpcUrl:'https://soroban-testnet.stellar.org',
  networkPassphrase:'Test SDF Network ; September 2015',
  contracts:Object.freeze({
    world:'CATC74L36BCGYLDN3RKKD4RKAMTWMDGXU2WS2LMY2J5MDFJE62Z55PA7',
    rules:'CCJ7Z7EPGP5CPURXM3RJENRPVTNBJH5CCD3RX5LGXLMMZIKBYJU2WGTR',
    ranking:'CB3TUDQCEECKBTQ2BHJ5E2ONETIWVWX3YIE5MWMPE3XSKCC7OH2ICTJT',
    settlement:'CBZA7D7LUJYNZM7FOYP6LZ5HMK7STAA5GJABHEQITWZ3D7FUUCUKH6A6',
    commerce:'CB2SA4FQI6I3WKOHYFR5SHYSEZFB6YQ3NZ2NL5TCIRQ4I7ZMZ6VNDEJ5'
  }),
  settlementEnabled:false,
  reviewEnabled:false
});
