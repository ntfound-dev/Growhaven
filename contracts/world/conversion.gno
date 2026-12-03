package world_full

import ("strconv"; grow "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow")

var convertedCoin int64

func conversionDebit(f *farm,coins int)string{
 if f==nil||!f.tutorialHarvested||!f.tutorialSold||f.profession==""||coins<=0||coins>1000000||f.coins<coins{return "conversion debit unavailable"}
 if convertedCoin>9223372036854775807-int64(coins)||spentCoin>9223372036854775807-int64(coins)||f.conversionSpent>9223372036854775807-int64(coins)||f.cashFlows[0].investment>9223372036854775807-int64(coins){return "conversion accounting limit"}
 f.coins-=coins
 spendCoin(coins)
 convertedCoin+=int64(coins)
 f.conversionSpent+=int64(coins)
 // Acquisition of an external token is a General investment outflow,
 // not NPC consumption or income. Historical cash-flow wire format stays v1.
 f.cashFlows[0].investment+=int64(coins)
 return ""
}
// The only public Coin conversion write. Immediate caller owns the farm
// and receives GROW. If settlement panics, the entire transaction rolls back,
// including Coin supply, investment and conversion counters.
func ConvertCoin(cur realm,season,coins int,expectedGrow int64)int64{
 owner:=caller(cur)
 if season<1||season>60||expectedGrow<=0||expectedGrow>10000000{panic("invalid conversion quote")}
 must(conversionDebit(requireFarm(owner),coins))
 n:=grow.SettleConversion(cross(cur),season,owner,coins,expectedGrow)
 if n!=expectedGrow{panic("conversion settlement mismatch")}
 return n
}
func CoinConversionState(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 return "v1|"+strconv.FormatInt(f.conversionSpent,10)+"|"+strconv.FormatInt(convertedCoin,10)
}
