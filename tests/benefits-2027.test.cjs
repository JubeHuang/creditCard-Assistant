// Run from repository root: node --test tests/benefits-2027.test.cjs
const fs = require("node:fs");
const assert = require("node:assert/strict");
const sources = ["cards.js","cardBenefitOverrides.js","userProfile.js"].map(p=>fs.readFileSync(p,"utf8")).join("\n");
const app = fs.readFileSync("app.js","utf8").split("// UI helpers")[0];
const { CARDS, calcRewardForCard, calcWithBestPayment } = new Function(sources+"\n"+app+"\nreturn { CARDS, calcRewardForCard, calcWithBestPayment };")();

const tests = [
  ["2026 Japan cap", "esun_kumamon_jpy","2026-12-31",{},600],
  ["2027 Japan cap", "esun_kumamon_jpy","2027-01-01",{},500],
  ["Japan new merchant","esun_kumamon_jpy","2027-01-01",{merchant:"PARCO"},500],
  ["Japan quarter end","esun_kumamon_jpy","2027-03-31",{},500],
  ["Japan Q2 base","esun_kumamon_jpy","2027-04-01",{},100],
  ["Japan after Q2","esun_kumamon_jpy","2027-07-01",{},0],
  ["2026 PayPay","esun_kumamon_jpy","2026-12-31",{payments:["paypay"]},100],
  ["2027 PayPay","esun_kumamon_jpy","2027-01-01",{payments:["paypay"]},400],
  ["PayPay after Q1","esun_kumamon_jpy","2027-04-01",{payments:["paypay"]},0],
  ["Korea qualified","esun_kumamon_jpy","2027-01-01",{country:"KR",currency:"KRW",merchant:"Olive Young",kumamonKoreaQualified:true},500],
  ["Korea not qualified","esun_kumamon_jpy","2027-01-01",{country:"KR",currency:"KRW",merchant:"Olive Young"},250],
  ["Korea currency mismatch","esun_kumamon_jpy","2027-01-01",{country:"KR",currency:"TWD",merchant:"Olive Young",kumamonKoreaQualified:true},250],
  ["NOL online only","esun_kumamon_jpy","2027-01-01",{country:"KR",currency:"KRW",merchant:"NOL World",channel:"online",kumamonKoreaQualified:true},250],
  ["NOL offline no bonus","esun_kumamon_jpy","2027-01-01",{country:"KR",currency:"KRW",merchant:"NOL World",kumamonKoreaQualified:true},0],
  ["JKOPay","esun_kumamon_jpy","2027-01-01",{country:"TW",merchant:"餐廳",payments:["jkopay"]},450],
  ["JKOPay convenience excluded","esun_kumamon_jpy","2027-01-01",{country:"TW",merchant:"全家",payments:["jkopay"]},0],
  ["JKOPay before Q1","esun_kumamon_jpy","2026-12-31",{country:"TW",merchant:"餐廳",payments:["jkopay"]},0],
  ["Richart LINE Pay","taishin_richart","2027-01-01",{country:"TW",merchant:"餐廳",payments:["line_pay"]},230],
  ["Richart Chill 2026","taishin_richart","2026-12-31",{country:"TW",merchant:"海底撈"},1000],
  ["Richart Chill 2027 continued","taishin_richart","2027-01-01",{country:"TW",merchant:"海底撈"},1000],
  ["Richart Pinkoi first day","taishin_richart","2027-01-01",{country:"TW",channel:"online",merchant:"Pinkoi"},500],
  ["Richart KX last day","taishin_richart","2027-03-31",{country:"TW",merchant:"KX PILATES"},500],
  ["Richart Pinkoi expired","taishin_richart","2027-04-01",{country:"TW",channel:"online",merchant:"Pinkoi"},30],
  ["Richart new merchant","taishin_richart","2027-01-01",{country:"TW",merchant:"壽司郎"},1000],
  ["Richart new merchant 2026","taishin_richart","2026-12-31",{country:"TW",merchant:"壽司郎"},30],
  ["Richart removed merchant","taishin_richart","2027-01-01",{country:"TW",merchant:"PUMA"},30],
  ["Richart coupon claimed","taishin_richart","2027-01-01",{country:"TW",merchant:"餐廳",payments:["line_pay"],richartLinePayCouponQualified:true},300],
  ["Richart coupon last day","taishin_richart","2027-03-31",{country:"TW",merchant:"餐廳",payments:["line_pay"],richartLinePayCouponQualified:true},300],
  ["Richart coupon expired","taishin_richart","2027-04-01",{country:"TW",merchant:"餐廳",payments:["line_pay"],richartLinePayCouponQualified:true},230],
  ["Richart coupon floor","taishin_richart","2027-01-01",{amount:199,country:"TW",merchant:"餐廳",payments:["line_pay"],richartLinePayCouponQualified:true},5],
  ["Richart coupon cap","taishin_richart","2027-01-01",{amount:50000,country:"TW",merchant:"餐廳",payments:["line_pay"],richartLinePayCouponQualified:true},1450],
  ["Richart coupon foreign currency excluded","taishin_richart","2027-01-01",{country:"TW",currency:"USD",merchant:"餐廳",payments:["line_pay"],richartLinePayCouponQualified:true},30],
  ["Richart coupon allpay excluded","taishin_richart","2027-01-01",{country:"TW",merchant:"餐廳",payments:["fullpay"],richartLinePayCouponQualified:true},230],
  ["Richart coupon 7-11 excluded","taishin_richart","2027-01-01",{country:"TW",merchant:"7-11",payments:["line_pay"],richartLinePayCouponQualified:true},0],
  ["Richart Chill and coupon","taishin_richart","2027-01-01",{country:"TW",merchant:"Pinkoi",channel:"online",payments:["line_pay"],richartLinePayCouponQualified:true},570],
  ["Richart Pay+","taishin_richart","2027-12-31",{country:"KR",merchant:"GS25",payments:["taishin_pay_plus"]},380],
  ["Richart qualified insurance","taishin_richart","2027-01-01",{country:"TW",merchant:"合格一次付清保費"},130],
  ["Richart unspecified insurance","taishin_richart","2027-01-01",{country:"TW",merchant:"保費"},30]
];
function runTests(CARDS, calcRewardForCard) {
  return tests.map(([name,id,benefitDate,ctx,expected]) => {
    const card=CARDS.find(c=>c.card_id===id);
    const result=calcRewardForCard(card,{amount:10000,currency:"TWD",country:"JP",channel:"offline",merchant:"BicCamera",payments:["physical_card"],benefitDate,...ctx},1);
    return {name,expected,actual:result.netRewardTWD,pass:Math.abs(result.netRewardTWD-expected)<0.0001};
  });
}

for (const { name, expected, actual, pass } of runTests(CARDS,calcRewardForCard)) {
  assert.ok(pass, name+": expected "+expected+", got "+actual);
  console.log("PASS "+name);
}
console.log(tests.length+" benefit tests passed");

// U Bear JKOPay regression cases. All amounts are single purchases in TWD.
const jkoCases = [
  ["U Bear offline JKOPay", "esun_ubear", {}, 30],
  ["U Bear online JKOPay not double-counted", "esun_ubear", {channel:"online"}, 30],
  ["U Bear online shared cap", "esun_ubear", {amount:10000}, 250],
  ["U Bear convenience store exclusion", "esun_ubear", {merchant:"全家"}, 0],
  ["U Bear insurance not online bonus", "esun_ubear", {merchant:"保費"}, 10],
  ["U Bear last day", "esun_ubear", {benefitDate:"2027-02-28"}, 30],
  ["U Bear expired", "esun_ubear", {benefitDate:"2027-03-01"}, 0],
  ["Kumamon before 2027", "esun_kumamon_jpy", {}, 0],
  ["Kumamon 2027 JKOPay", "esun_kumamon_jpy", {benefitDate:"2027-01-01"}, 65]
];
for (const [name, id, ctx, expected] of jkoCases) {
  const card = CARDS.find(c => c.card_id === id);
  const result = calcRewardForCard(card, {country:"TW",currency:"TWD",channel:"offline",merchant:"餐廳",amount:1000,payments:["jkopay"],benefitDate:"2026-12-17",...ctx},1);
  assert.ok(Math.abs(result.netRewardTWD-expected)<1e-6, name+": expected "+expected+", got "+result.netRewardTWD);
  console.log("PASS "+name);
}
console.log(jkoCases.length+" JKOPay tests passed");

const auditCases = [
 ["U Bear official Shopee example", "esun_ubear", {amount:6666,merchant:"蝦皮",channel:"online",payments:["physical_card"]},199],
 ["U Bear official LINE Pay example", "esun_ubear", {amount:133,merchant:"餐廳",payments:["line_pay"]},3],
 ["U Bear offline Apple Pay not online bonus", "esun_ubear", {amount:1000,payments:["apple_pay"]},10],
 ["U Bear Google One direct", "esun_ubear", {amount:1000,merchant:"Google One",channel:"online",payments:["physical_card"]},100],
 ["U Bear 全盈+Pay", "esun_ubear", {payments:["fullpay"]},30],
 ["U Bear 全支付", "esun_ubear", {payments:["allpay"]},30],
 ["U Bear not false cap warning", "esun_ubear", {amount:133,payments:["line_pay"]},3],
 ["Richart official example 7-11 LINE Pay", "taishin_richart", {merchant:"7-11",payments:["line_pay"]},0],
 ["Richart official example 7-11 Taishin Pay", "taishin_richart", {merchant:"7-11",payments:["taishin_pay"]},38],
 ["Richart official example Breeze LINE Pay overseas currency excluded from bonus", "taishin_richart", {merchant:"微風廣場",currency:"USD",payments:["line_pay"]},3],
 ["Richart cap overflow", "taishin_richart", {payments:["line_pay"],richartCreditLimitTWD:100000,richartSpecifiedSpendTWD:399500},13],
 ["Richart cap exhausted", "taishin_richart", {payments:["line_pay"],richartCreditLimitTWD:100000,richartSpecifiedSpendTWD:400000},3],
 ["Richart fractional reward", "taishin_richart", {amount:199,payments:["line_pay"]},4],
 ["Kumamon PayPay wrong currency", "esun_kumamon_jpy", {country:"JP",currency:"JPY",payments:["paypay"]},0],
];
for(const [name,id,extra,expected] of auditCases){
 const result=calcRewardForCard(CARDS.find(c=>c.card_id===id),{amount:1000,country:"TW",currency:"TWD",channel:"offline",merchant:"餐廳",payments:["physical_card"],benefitDate:"2027-01-15",...extra},1);
 assert.ok(Math.abs(result.netRewardTWD-expected)<1e-6,name+": "+result.netRewardTWD+" != "+expected);
 if(name.includes("false cap warning")) assert.ok(!result.notes.some(n=>n.type==="warning"&&n.text.includes("已達上限")),name);
 console.log("PASS "+name);
}
const bestJK=calcWithBestPayment(CARDS.find(c=>c.card_id==="esun_kumamon_jpy"),{amount:1000,country:"TW",currency:"TWD",channel:"offline",merchant:"餐廳",payments:null,benefitDate:"2027-01-15"},1);
assert.ok(bestJK.suggestedPayment==="jkopay"&&bestJK.netRewardTWD===65,"Kumamon auto JKOPay");
