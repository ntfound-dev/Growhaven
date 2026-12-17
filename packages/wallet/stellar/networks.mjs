// Verified deployment CI 49802669796; signed smoke CI 49925789707.
// Never use the predicted TGROW address from the disposable deployment manifest.
export const STELLAR_TESTNET = Object.freeze({
  rpcUrl:'https://soroban-testnet.stellar.org',
  networkPassphrase:'Test SDF Network ; September 2015',
  contracts:Object.freeze({
    world:'CBPSKUQ5R3MPG237LJL3WPV3H4GGVF3GABUXYA65JJKU6XG7TJSTPO7D',
    rules:'CBO3F2D7B4B6PXYT332JC7LZT7GG77TG3LUI55J2QDMBLXSLSTOSJGM5',
    ranking:'CDREK5NKXEZ2KB25OX3DIKKUNQHMYRTJ67YKCCUW5E2HAU5TJWPR5TZI',
    settlement:'CAH5OJEBEAMNFRQOAVKTHFRAHMIHMUG7OGFZZJM5M22MVBNGRCPI5K2O',
    commerce:'CA5FJNEBTBKUSK567WWWI2FF6GVR753QEB3NRZEA2N2R33AFVB5JTYZQ'
  }),
  settlementEnabled:false,
  reviewEnabled:false
});
