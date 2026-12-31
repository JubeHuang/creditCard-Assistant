const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const elements = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([, id]) => [id, {
  value: '', innerHTML: '', style: {}, dataset: {},
  classList: { remove() {}, add() {}, toggle() {} }, addEventListener() {},
}]));
// Stateful attributes/classes for the accessible card disclosure.
const listHeader = elements['card-list-header'];
const listAttributes = new Map([['aria-expanded','false']]);
listHeader.getAttribute = key => listAttributes.get(key) ?? null;
listHeader.setAttribute = (key,value) => listAttributes.set(key,value);
for(const [id, initial] of [['card-list-body',['hidden']],['card-list-toggle',[]]]){
  const classes = new Set(initial);
  elements[id].classList = {
    contains: c => classes.has(c),
    toggle(c,force = !classes.has(c)){if(force)classes.add(c);else classes.delete(c);return force;}
  };
}
Object.assign(elements.amount, { value: '1000' });
elements.currency.value = 'TWD';
elements.country.value = 'TW';
elements.merchant.value = '海底撈';
const paymentButtons = [...html.matchAll(/data-val="([^"]+)" onclick="toggleMulti/g)].map(([, val]) => {
  const classes = new Set();
  return { dataset: { val }, hidden: false, disabled: false,
    classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) } };
});
const context = vm.createContext({
  document: {
    getElementById: id => elements[id] || null,
    querySelector: selector => {
      assert.ok(!selector.includes('weekend-group'));
      return selector.includes('channel-group') ? { dataset: { val: 'online' } } : null;
    },
    querySelectorAll: selector => selector === '#payment-group .toggle' ? paymentButtons
      : selector === '#payment-group .toggle.active' ? paymentButtons.filter(b => b.classList.contains('active')) : [],
    addEventListener() {},
  },
  // Keep activity-label tests independent of the date the test is run.
  Date: class extends Date { constructor(...args) { super(...(args.length ? args : ['2026-09-30T00:00:00+08:00'])); } },
});
for (const file of ['cards.js', 'cardBenefitOverrides.js', 'userProfile.js', 'app.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}
const run = code => vm.runInContext(code, context);

test('removed payment methods and Android store do not remain in active card data', () => {
  assert.doesNotMatch(run('JSON.stringify(CARDS)'), /google_wallet|samsung_pay|Google Play/i);
  assert.doesNotMatch(run('JSON.stringify(getAllMerchants())'), /Google Play/i);
});

test('Chill tiers retain merchant-specific rates and a single shared label', () => {
  for (const [merchant, rate] of [['海底撈', 0.10], ['Netflix', 0.05], ['蝦皮', 0.033]]) {
    const result = run(`calcRewardForCard(CARDS.find(c => c.card_id === 'taishin_richart'), {
      amount: 1000, currency: 'TWD', country: 'TW', channel: 'online',
      merchant: ${JSON.stringify(merchant)}, payments: ['physical_card']
    }, 1)`);
    assert.ok(Math.abs(result.effectiveRate - rate) < 1e-10, merchant);
    assert.equal(result.netRewardTWD, 1000 * rate);
    assert.equal(result.notes.filter(n => n.text === 'Chill刷指定通路加碼').length, 1);
    assert.equal(result.ruleDetails.filter(d => d.rule.scope.plan === 'chill_shua').length, 1);
  }
  assert.equal((elements['card-list-body'].innerHTML.match(/Chill刷指定通路加碼/g) || []).length, 1);
});

test('page initializes and calculates without a holiday input', () => {
  assert.doesNotMatch(html, /weekend-group|是否假日／國定假日/);
  assert.equal(elements['card-list-count'].textContent, 9);
  run('calculate()');
  assert.match(elements.results.innerHTML, /回饋排名/);
  assert.match(elements.results.innerHTML, /Chill刷指定通路加碼/);
  assert.equal(run("scopeMatches({weekday: 'weekend_or_holiday'}, {}, {})"), false);
  elements.merchant.value = '';
  run('calculate()');
  assert.match(elements.results.innerHTML, /一般消費/);
});


test('country changes show exactly the requested payments and clear hidden selections', () => {
  const expected = {
    TW: ['line_pay', 'apple_pay', 'physical_card', 'taishin_pay', 'fullpay', 'allpay', 'jkopay'],
    JP: ['line_pay', 'apple_pay', 'physical_card', 'taishin_pay_plus', 'paypay'],
    KR: ['line_pay', 'apple_pay', 'physical_card', 'taishin_pay_plus'],
  };
  elements.merchant.value = '';
  for (const country of ['TW', 'JP', 'KR', 'US', 'EU', 'TH', 'SG', 'OTHER', 'TW']) {
    paymentButtons.forEach(b => b.classList.add('active'));
    elements.country.value = country;
    run('updatePaymentAvailability()');
    const allowed = expected[country] || ['apple_pay', 'physical_card'];
    assert.deepEqual(paymentButtons.filter(b => !b.hidden).map(b => b.dataset.val), allowed);
    paymentButtons.filter(b => b.hidden).forEach(b => {
      assert.equal(b.disabled, true);
      assert.equal(b.classList.contains('active'), false);
    });
    assert.doesNotMatch(elements.results.innerHTML, /card-result|results-header/);
    const results = run(`CARDS.map(card => calcWithBestPayment(card, {
      amount: 1000, currency: 'TWD', country: '${country}', channel: 'offline', merchant: '', payments: null
    }, 1))`);
    for (const r of results) assert.ok(allowed.includes(r.suggestedPayment), r.suggestedPayment);
  }
  paymentButtons.forEach(b => b.classList.remove('active'));
});

test('new official merchants are searchable and receive the correct card bonus', () => {
  for (const merchant of ['日本MITSUI', 'LaLaport', 'Montbell', 'Alpen', '人形町今半']) {
    assert.equal(run(`Boolean(getAllMerchants()[getMerchantDisplayName(${JSON.stringify(merchant)})])`), true);
    const result = run(`calcRewardForCard(CARDS.find(c => c.card_id === 'esun_kumamon_jpy'), {
      amount: 1000, currency: 'JPY', country: 'JP', channel: 'offline',
      merchant: ${JSON.stringify(merchant)}, payments: ['physical_card']
    }, 1)`);
    assert.equal(result.netRewardTWD, 70, merchant);
    assert.ok(result.ruleDetails.some(d => d.rule.rule_id === 'kumamon_japan_specified_bonus_6pct_cap500'));
  }
  const sport = run(`calcRewardForCard(CARDS.find(c => c.card_id === 'sinopac_sport'), {
    amount: 1000, currency: 'TWD', country: 'TW', channel: 'offline',
    merchant: '喬山生機', payments: ['physical_card']
  }, 1)`);
  assert.equal(sport.netRewardTWD, 50);
});


test('spending limits use each bonus rate and its period, including shared caps', () => {
  for (const [id, merchant, payment, expected] of [
    ['sinopac_dawho', '', 'physical_card', '可刷金額約 NT$16,000'],
    ['sinopac_sport', '', 'apple_pay', '可刷金額約 NT$5,000'],
    ['sinopac_sport', '', 'apple_pay', '可刷金額約 NT$10,000'],
    ['esun_ubear', 'Netflix', 'physical_card', '可刷金額約 NT$1,000'],
    ['sinopac_bibei_usd', 'Amazon', 'physical_card', '可刷金額約 NT$20,000'],
  ]) {
    const result = run(`calcRewardForCard(CARDS.find(c => c.card_id === '${id}'), {
      amount: 1000, currency: 'TWD', country: 'TW', channel: 'online',
      merchant: ${JSON.stringify(merchant)}, payments: ['${payment}']
    }, 1)`);
    assert.ok(result.notes.some(n => n.text.includes(expected)), expected);
  }
  const shared = run(`getSpendingLimitNotes([
    {rule: {rule_id: 'a', rate: 0.01, shared_cap_group: 'same', cap: {max_reward_twd: 100, period: 'quarter'}}},
    {rule: {rule_id: 'b', rate: 0.03, shared_cap_group: 'same', cap: {max_reward_twd: 100, period: 'quarter'}}}
  ])`);
  assert.match(shared[0].text, /可刷金額約 NT\$2,500/);
  assert.match(shared[0].text, /共用額度/);
  elements.country.value = 'TW';
  elements.merchant.value = '';
  run('calculate()');
  assert.match(elements.results.innerHTML, /可刷金額約 NT\$16,000/);
});


test('Korean Pay+ merchants are searchable and use the existing country/payment rule', () => {
  const merchants = run("CARDS.find(c => c.card_id === 'taishin_richart').merchant_groups.taishin_pay_plus_kr");
  assert.equal(merchants.length, 32);
  for (const merchant of merchants) {
    assert.equal(run(`Boolean(getAllMerchants()[getMerchantDisplayName(${JSON.stringify(merchant)})])`), true, merchant);
  }
  for (const [country, payment, eligible] of [['KR', 'taishin_pay_plus', true], ['TW', 'physical_card', false], ['KR', 'physical_card', false]]) {
    const result = run(`calcRewardForCard(CARDS.find(c => c.card_id === 'taishin_richart'), {
      amount: 1000, currency: 'TWD', country: '${country}', channel: 'offline',
      merchant: 'GS25', payments: ['${payment}']
    }, 1)`);
    assert.equal(result.ruleDetails.some(d => d.rule.rule_id === 'richart_payzhe_taishinpayplus_jpkr_bonus_3_5pct'), eligible);
    assert.equal(result.notes.some(n => n.text.includes('韓國台新Pay+合作店家')), eligible);
    if (eligible) { assert.equal(result.netRewardTWD, 38); assert.equal(result.fxFee, 0); }
  }
});

function cubeQuote(merchant, transactionDate, overrides={}) {
  const ctx={amount:1000,currency:'TWD',country:'TW',channel:'online',merchant,payments:['physical_card'],transactionDate,...overrides};
  return run("calcRewardForCard(CARDS.find(c=>c.card_id==='cathay_cube'),"+JSON.stringify(ctx)+",1)");
}
test('CUBE date boundaries use Taipei midnight, retain 2026, expire 2027 H1',()=>{
  assert.equal(cubeQuote('淘寶','2026-12-31').netRewardTWD,30);
  assert.equal(cubeQuote('淘寶','2027-01-01').netRewardTWD,3);
  assert.equal(cubeQuote('Booking.com','2026-12-31T15:59:59Z').netRewardTWD,30);
  assert.equal(cubeQuote('Booking.com','2026-12-31T16:00:00Z').netRewardTWD,3);
  assert.equal(cubeQuote('ChatGPT','2027-06-30').netRewardTWD,30);
  assert.equal(cubeQuote('ChatGPT','2027-07-01').netRewardTWD,0);
  assert.match(run("JSON.stringify(CARDS.find(c=>c.card_id==='cathay_cube'))"),/淘寶/);
  assert.equal(run("getAllMerchants('2027-01-01')['淘寶']?.includes('CUBE 卡')||false"),false);
  assert.equal(run("getAllMerchants('2027-01-01')['東橫INN'].includes('CUBE 卡')"),true);
});
test('CUBE merchant changes, channel restrictions and non-stacking plans',()=>{
  for(const m of ['淘寶','天貓','Booking.com','Airbnb','Hotels.com','Expedia','IKEA 宜家家居','TAIL','臺鐵','iRent','和運租車','拓元售票']) assert.equal(cubeQuote(m,'2027-01-01').netRewardTWD,3,m);
  for(const m of ['ChatGPT','Claude','HBO Max','Agoda','Trip.com','東橫INN','台灣高鐵']) assert.equal(cubeQuote(m,'2027-01-01').netRewardTWD,30,m);
  assert.ok(cubeQuote('Uber Eats','2027-01-01').notes.some(n=>n.text.includes('樂饗購')));
  const family=cubeQuote('全家','2027-01-01',{channel:'offline'});
  assert.equal(family.netRewardTWD,20);assert.equal(family.ruleDetails.length,1);
  assert.equal(cubeQuote('7-11','2027-01-01',{channel:'offline'}).netRewardTWD,20);
  assert.equal(cubeQuote('7-11','2027-01-01',{channel:'offline',payments:['line_pay']}).netRewardTWD,0);
  assert.equal(cubeQuote('7-11','2027-01-01').netRewardTWD,0);
  assert.equal(cubeQuote('LOPIA','2027-01-01',{channel:'offline'}).netRewardTWD,20);
  assert.equal(cubeQuote('Netflix','2027-01-01',{payments:['line_pay']}).netRewardTWD,3);
  assert.equal(cubeQuote('Netflix','2027-01-01',{installment:true}).netRewardTWD,3);
  assert.equal(cubeQuote('SUICA','2027-01-01',{payments:['apple_pay']}).netRewardTWD,30);
});
test('CUBE 全支付 / PX Pay distinct from 全盈+Pay',()=>{
  for(const payment of ['allpay','pxpay']){
    const result=cubeQuote('全聯','2027-01-01',{channel:'offline',payments:[payment]});
    assert.equal(result.netRewardTWD,20);assert.ok(result.notes.some(n=>n.text.includes('全支付')));
  }
  assert.equal(cubeQuote('大全聯','2027-01-01',{channel:'offline',payments:['pxpay']}).netRewardTWD,0);
  assert.equal(cubeQuote('大全聯','2027-01-01',{channel:'offline',payments:['allpay']}).netRewardTWD,20);
  for(const payment of ['fullpay','physical_card','line_pay']) assert.equal(cubeQuote('全聯','2027-01-01',{channel:'offline',payments:[payment]}).netRewardTWD,0);
  assert.equal(run("calcWithBestPayment(CARDS.find(c=>c.card_id==='cathay_cube'),{amount:1000,currency:'TWD',country:'TW',channel:'offline',merchant:'全聯',payments:null,transactionDate:'2027-01-01'},1).suggestedPayment"),'allpay');
});
test('CUBE March 1 cap, partial overflow, excluded base',()=>{
  const known={cubeCreditLimitTWD:100000,cubeMonthlySpecifiedSpendTWD:299500};
  assert.equal(cubeQuote('ChatGPT','2027-02-28',known).netRewardTWD,30);
  assert.equal(cubeQuote('ChatGPT','2027-03-01',known).netRewardTWD,17);
  assert.equal(cubeQuote('ChatGPT','2027-03-01',{...known,cubeMonthlySpecifiedSpendTWD:300000}).netRewardTWD,3);
  assert.equal(cubeQuote('7-11','2027-03-01',{...known,channel:'offline'}).netRewardTWD,10);
  assert.ok(cubeQuote('ChatGPT','2027-03-01').notes.some(n=>n.text.includes('未填永久信用額度')));
  assert.ok(cubeQuote('ChatGPT','2027-02-28').notes.some(n=>n.text.includes('500,000')));
  assert.ok(cubeQuote('ChatGPT','2027-03-01').notes.some(n=>n.text.includes('200,000')));
});
test('CUBE foreign offline and fixed plan are distinct',()=>{
  assert.equal(cubeQuote('任意海外實體店','2027-01-01',{country:'JP',channel:'offline'}).netRewardTWD,15);
  assert.equal(cubeQuote('任意海外實體店','2027-01-01',{country:'JP',channel:'offline',cubePlan:'fixed'}).netRewardTWD,10);
  assert.equal(cubeQuote('ChatGPT','2027-01-01',{cubePlan:'fixed'}).netRewardTWD,12);
  assert.equal(cubeQuote('任意店家','2027-01-01').netRewardTWD,3);
  assert.equal(cubeQuote('保費','2027-01-01',{cubePlan:'fixed'}).netRewardTWD,3);
});

test('CUBE official 2026-12-15 cap notice p2-3: exhausted, raised limit, two purchases',()=>{
  // Merchant used as a representative qualifying Level 2 specified purchase;
  // the bank example states that the overflow is eligible general spending.
  const quote=(date,amount,limit,spent)=>cubeQuote('ChatGPT',date,{amount,cubeCreditLimitTWD:limit,cubeMonthlySpecifiedSpendTWD:spent}).netRewardTWD;
  assert.equal(quote('2027-03-30',100000,800000,1000000),300);
  const first=quote('2027-03-31',300000,1300000,1100000);
  const second=quote('2027-03-31',300000,1300000,1400000);
  assert.equal(first,9000);
  assert.equal(second,3600);
  assert.equal(first+second,12600);
  // April purchase, with externally supplied April cumulative amount of zero.
  // Does NOT test automatic cross-month refund accounting.
  assert.equal(quote('2027-04-06',300000,1300000,0),9000);
});
test('CUBE pre-March estimates warn about month-end check and bank consumption date takes precedence',()=>{
  const known={cubeCreditLimitTWD:100000,cubeMonthlySpecifiedSpendTWD:299500};
  const jan=cubeQuote('ChatGPT','2027-02-28',known);
  assert.ok(jan.notes.some(n=>n.text.includes('月底信用額度檢核')));
  assert.equal(cubeQuote('ChatGPT','2027-02-28',{...known,consumptionDate:'2027-03-01'}).netRewardTWD,17);
  assert.equal(cubeQuote('淘寶','2026-12-31',{consumptionDate:'2027-01-01'}).netRewardTWD,3);
});
test('CUBE verified branch names and explicitly excluded transactions',()=>{
  for(const merchant of ['LaLaport','LaLaport其他分店','MITSUI OUTLET PARK','Max'])assert.equal(cubeQuote(merchant,'2027-03-01').netRewardTWD,3,merchant);
  for(const merchant of ['LaLaport南港','LaLaport台中','MITSUI OUTLET PARK 林口','HBO Max'])assert.equal(cubeQuote(merchant,'2027-03-01').netRewardTWD,30,merchant);
  assert.equal(cubeQuote('PChome','2027-03-01',{cubeExcludedSpecified:true}).netRewardTWD,3);
  assert.equal(cubeQuote('PChome','2027-03-01',{cubeExcludedAllRewards:true}).netRewardTWD,0);
  assert.equal(cubeQuote('全聯','2027-03-01',{payments:['allpay'],cubeExcludedAllRewards:true}).netRewardTWD,0);
});

test('CUBE common terms 2-3,7 official examples: final plan and rounded points',()=>{
  const travel=cubeQuote('雄獅旅遊','2027-01-10',{amount:1800,cubePlan:'le_savor'});
  assert.equal(travel.netRewardTWD,5);
  const shopping=cubeQuote('新光三越','2027-01-10',{amount:3000,cubePlan:'le_savor',channel:'offline'});
  assert.equal(shopping.netRewardTWD,90);
  assert.equal(shopping.needsPlanSwitch,false);
  const agoda=cubeQuote('Agoda','2027-01-20',{amount:5000,authorizationDate:'2027-01-15',consumptionDate:'2027-01-20',cubePlan:'fun_travel'});
  assert.equal(agoda.netRewardTWD,150);
  assert.ok(agoda.notes.some(n=>n.text.includes('授權日與消費日不同')));
  assert.equal(cubeQuote('Agoda','2027-01-20',{amount:5000,cubePlan:'le_savor'}).netRewardTWD,15);
  assert.ok(cubeQuote('ChatGPT','2027-03-01').notes.some(n=>n.text.includes('每日限切換一次')));
});
test('CUBE common terms 4,12,14-15,17,19: exclusions and cross-border fee',()=>{
  for(const m of ['國泰人壽躉繳保費','國泰人壽投資型保費','國泰人壽利率變動型年金保費','信用卡年費','帳單分期','醫療費','國泰不動產租金代收'])assert.equal(cubeQuote(m,'2027-03-01').netRewardTWD,0,m);
  assert.equal(cubeQuote('保費','2027-03-01').netRewardTWD,3);
  assert.equal(cubeQuote('ChatGPT','2027-03-01',{installment:true}).netRewardTWD,3);
  assert.equal(cubeQuote('ChatGPT','2027-03-01',{payments:['line_pay']}).netRewardTWD,3);
  assert.equal(cubeQuote('ChatGPT','2027-03-01',{cubeIneligibleAccount:true}).netRewardTWD,0);
  assert.equal(cubeQuote('任意小額支付店家','2027-03-01',{cubeSmallPayment:true}).netRewardTWD,0);
  assert.equal(cubeQuote('全家','2027-03-01',{channel:'offline',cubeSmallPayment:true,cubePlan:'selected'}).netRewardTWD,20);
  assert.equal(cubeQuote('ChatGPT','2027-03-01',{cubeCrossBorder:true}).fxFee,15);
  assert.equal(cubeQuote('ChatGPT','2027-03-01',{cubeCrossBorder:true}).netRewardTWD,15);
  assert.equal(cubeQuote('ChatGPT','2027-03-01',{currency:'USD'}).fxFee,15);
  assert.equal(cubeQuote('任意網店','2027-03-01',{cubeCrossBorder:true}).ruleDetails.some(d=>d.rule.scope.plan==='fun_travel'),false);
});

test('CUBE visible merchant restrictions: explicit exclusions across six plans',()=>{
  const date='2027-03-01';
  const q=(m,kind,more={})=>cubeQuote(m,date,{cubeTransactionType:kind,...more});
  for(const [m,kind,more] of [
    ['PChome','stored_value',{}],['小樹購','electronic_ticket',{}],['酷澎','non_taiwan_merchant',{}],
    ['新光三越','independent_counter',{channel:'offline'}],['國內餐飲','meal_voucher',{}],
    ['Uber','airport_transfer',{}],['中華航空','airline_non_ticket',{}],['東橫INN','package',{}],
    ['雄獅旅行社','franchise',{}],['車麻吉','fuel',{}],['車麻吉','charging',{}],['uTagGo','monthly_parking',{}],
    ['台塑石油加油站','wallet_topup',{channel:'offline'}],['統一速邁樂','wrong_branch',{channel:'offline'}],
    ['台塑生醫','third_party_gateway',{channel:'offline'}],['台塑生醫','eligible',{channel:'online'}],
    ['全聯','tobacco_alcohol',{payments:['allpay'],channel:'offline'}],['大全聯','infant_formula',{payments:['allpay'],channel:'offline'}],
  ]) {
    const r=q(m,kind,more);assert.ok(!r.ruleDetails.some(d=>d.rule.cube_specified),m+' '+kind);
  }
  assert.equal(q('全聯','tobacco_alcohol',{payments:['allpay'],channel:'offline'}).netRewardTWD,0);
  assert.equal(q('大全聯','eligible',{payments:['allpay'],channel:'offline',cubeCrossBorder:true}).netRewardTWD,0);
  assert.equal(q('PChome','eligible').netRewardTWD,30);
  assert.equal(q('中華航空','eligible').netRewardTWD,30);
  assert.equal(q('車麻吉','eligible').netRewardTWD,20);
  assert.equal(q('台塑生醫','eligible',{channel:'offline'}).netRewardTWD,20);
  assert.equal(q('全聯','eligible',{payments:['allpay'],channel:'offline'}).netRewardTWD,20);
  assert.equal(q('Agoda','preauthorization').netRewardTWD,0);
  assert.ok(q('中華航空','unknown').notes.some(n=>n.text.includes('條件式估算')));
  assert.ok(q('U-POWER','unknown').notes.some(n=>n.text.includes('綠界')));
  assert.equal(q('酷澎','eligible',{country:'KR'}).ruleDetails.some(d=>d.rule.cube_specified),false);
});

test('CUBE explicitly allowed payment exceptions do not extend to other plans',()=>{
  assert.equal(cubeQuote('全家','2027-03-01',{channel:'offline',payments:['my_famipay'],cubePlan:'selected'}).netRewardTWD,20);
  assert.equal(cubeQuote('全家','2027-03-01',{channel:'offline',payments:['my_famipay'],cubePlan:'formosa'}).netRewardTWD,0);
  assert.equal(cubeQuote('台塑石油加油站','2027-03-01',{channel:'offline',payments:['formosa_pay']}).netRewardTWD,20);
  assert.equal(cubeQuote('台塑石油加油站','2027-03-01',{channel:'offline',payments:['formosa_pay'],cubeTransactionType:'stored_value'}).ruleDetails.some(d=>d.rule.cube_specified),false);
  assert.equal(cubeQuote('台塑生醫','2027-03-01',{channel:'offline',payments:['formosa_pay']}).netRewardTWD,0);
  assert.equal(cubeQuote('KKday','2027-03-01',{cubeTransactionType:'electronic_ticket'}).netRewardTWD,30);
  assert.equal(cubeQuote('任意小額支付店家','2027-03-01',{cubeSmallPayment:true,cubePlan:'fixed'}).netRewardTWD,0);
});

test('CUBE common third-party gateway exclusions and charging exception',()=>{
  const q=(m,kind,more={})=>cubeQuote(m,'2027-03-01',{cubeTransactionType:kind,...more});
  for(const m of ['ChatGPT','中華航空','新光三越','U-POWER'])assert.ok(!q(m,'third_party_gateway').ruleDetails.some(d=>d.rule.cube_specified),m);
  assert.equal(q('ChatGPT','third_party_qr').netRewardTWD,3);
  for(const m of ['U-POWER','EVOASIS','EVALUE','iCharging'])assert.equal(q(m,'approved_charging_gateway').netRewardTWD,20,m);
  assert.equal(q('ChatGPT','approved_charging_gateway').netRewardTWD,3);
  assert.ok(!q('全聯','eligible',{payments:['allpay'],channel:'offline',currency:'USD'}).ruleDetails.some(d=>d.rule.cube_specified));
});

test('CUBE quick comparison has no card-specific inputs; defaults to automatic plan and eligible estimate',()=>{
  for(const id of ['cube-credit-limit','cube-monthly-spend','cube-plan','cube-transaction-type','cube-small-payment','cube-installment','cube-ineligible-account','cube-excluded-specified','cube-excluded-all']){
    assert.equal(elements[id],undefined,id);
  }
  assert.equal(elements['cube-cross-border'],undefined);
  assert.doesNotMatch(html,/CUBE 跨境交易/);
  const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
  assert.match(source,/cubePlan:'auto', cubeTransactionType:'unknown'/);
  assert.doesNotMatch(source,/getElementById\('cube-(?:credit-limit|monthly-spend|plan|transaction-type|small-payment|installment|ineligible-account|excluded-specified|excluded-all|cross-border)'\)/);
  assert.equal(cubeQuote('PChome','2027-03-01',{cubePlan:'auto'}).netRewardTWD,30);
  assert.equal(cubeQuote('PChome','2027-03-01',{cubePlan:'auto',cubeTransactionType:'electronic_ticket'}).netRewardTWD,3);
});
test('CUBE ranking shows purchase/payment conditions without quota or internal diagnostic notes',()=>{
  const ctx={amount:1000,currency:'TWD',country:'TW',channel:'online',merchant:'PChome',payments:null,transactionDate:'2027-03-01',cubePlan:'auto',cubeTransactionType:'unknown'};
  const result=run("calcWithBestPayment(CARDS.find(c=>c.card_id==='cathay_cube'),"+JSON.stringify(ctx)+",1)");
  assert.equal(result.netRewardTWD,30);
  assert.ok(result.notes.some(n=>n.text.includes('200,000')),'internal cap details preserved');
  const notes=run("getRankingNotes(calcWithBestPayment(CARDS.find(c=>c.card_id==='cathay_cube'),"+JSON.stringify(ctx)+",1),"+JSON.stringify(ctx)+")");
  const shown=notes.map(n=>n.text).join('\n');
  assert.match(shown,/需切換方案：玩數位/);
  assert.match(shown,/直接刷卡/);
  assert.match(shown,/購買合格一般商品/);
  assert.match(shown,/儲值及電子票券不適用/);
  assert.match(shown,/每日限切換一次/);
  assert.doesNotMatch(shown,/指定消費上限|200,000|500,000|永久信用額度|已用指定消費|月底信用額度|退款/);
  run("(()=>{const ctx="+JSON.stringify(ctx)+";const result=calcWithBestPayment(CARDS.find(c=>c.card_id==='cathay_cube'),ctx,1);renderResults([result],ctx,1000);})()");
  assert.match(elements.results.innerHTML,/購買合格一般商品/);
  assert.doesNotMatch(elements.results.innerHTML,/指定消費上限|200,000|永久信用額度|部分規則已達上限/);
  const allpay={...ctx,merchant:'全聯',channel:'offline'};
  const allpayNotes=run("getRankingNotes(calcWithBestPayment(CARDS.find(c=>c.card_id==='cathay_cube'),"+JSON.stringify(allpay)+",1),"+JSON.stringify(allpay)+")");
  assert.ok(allpayNotes.some(n=>n.text.includes('使用 全支付 付款')));
  assert.ok(allpayNotes.some(n=>n.text.includes('菸酒')));
  const other=run("calcRewardForCard(CARDS.find(c=>c.card_id==='sinopac_dawho'),{amount:1000,currency:'TWD',country:'TW',channel:'online',merchant:'',payments:['physical_card']},1)");
  assert.ok(other.notes.some(n=>n.text.includes('16,000')));
});

test('Kumamon Korea qualification is shown only in Korea and reset when leaving',()=>{
  const field=elements['kumamon-korea-qualification'], checkbox=elements['kumamon-korea-qualified'];
  elements.country.value='KR'; run('updatePaymentAvailability()');
  assert.equal(field.hidden,false); assert.equal(checkbox.disabled,false);
  checkbox.checked=true;
  elements.country.value='JP'; run('updatePaymentAvailability()');
  assert.equal(field.hidden,true); assert.equal(checkbox.disabled,true); assert.equal(checkbox.checked,false);
  elements.country.value='KR'; run('updatePaymentAvailability()');
  assert.equal(field.hidden,false); assert.equal(checkbox.checked,false);
  elements.country.value='TW'; run('updatePaymentAvailability()');
});

test('compact form keeps country and channel together, including mobile CSS',()=>{
  const row=html.match(/<div class="input-row location-channel-row">([\s\S]*?)(?=<div class="field" style="margin-bottom:14px">)/);
  assert.ok(row);
  assert.match(row[1],/id="country"/);
  assert.match(row[1],/id="channel-group"/);
  assert.match(row[1],/data-val="online"/);
  assert.match(row[1],/data-val="offline"/);
  assert.doesNotMatch(row[1],/id="merchant"/);
  const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
  assert.match(css,/\.input-row\.location-channel-row\s*\{\s*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css,/#channel-group\s*\{\s*display: grid/);
});
test('country and channel still distinguish overseas fees and physical-store bonuses',()=>{
  const online=cubeQuote('ChatGPT','2027-03-01',{country:'US',channel:'online'});
  assert.equal(online.fxFee,15);
  assert.equal(online.netRewardTWD,15);
  const unknownOnline=cubeQuote('任意海外商店','2027-03-01',{country:'JP',channel:'online'});
  const physical=cubeQuote('任意海外商店','2027-03-01',{country:'JP',channel:'offline'});
  assert.equal(unknownOnline.ruleDetails.some(d=>d.rule.scope.plan==='fun_travel'),false);
  assert.equal(physical.ruleDetails.some(d=>d.rule.scope.plan==='fun_travel'),true);
  assert.equal(physical.fxFee,15);
  for(const [id,rule] of [
    ['sinopac_bibei_usd','bibei_foreign_offline_bonus_4pct_cap800'],
    ['dbs_eco','eco_overseas_offline_4pct_cap600'],
    ['dbs_aov','aov_overseas_offline_bonus_4pct_cap500'],
    ['esun_ubear','ubear_online_bonus_2pct_cap150']
  ]){
    const quote=channel=>run("calcRewardForCard(CARDS.find(c=>c.card_id==="+JSON.stringify(id)+"),"+JSON.stringify({amount:1000,currency:'TWD',country:'JP',channel,merchant:'',payments:['physical_card']})+",1)");
    const has=(channel)=>quote(channel).ruleDetails.some(d=>d.rule.rule_id===rule);
    assert.equal(has('online'),id==='esun_ubear',id);
    assert.equal(has('offline'),id!=='esun_ubear',id);
  }
});

test('header displays release date and a history icon rather than v1.0',()=>{
  assert.doesNotMatch(html,/信用卡回饋計算機 v1\.0/);
  assert.match(html,/<time datetime="2026-12-17"[^>]*>2026\/12\/17<\/time>/);
  assert.match(html,/class="history-icon"/);
  assert.doesNotMatch(html.match(/<div class="header-meta">[\s\S]*?<\/time>/)[0],/<button/);
});
test('held cards disclosure is a full-width button with synchronized chevron and accessibility state',()=>{
  assert.match(html,/<button class="card-list-header"[^>]*aria-expanded="false"[^>]*aria-controls="card-list-body"/);
  assert.match(html,/<svg class="card-list-toggle"[^>]*>[\s\S]*?<path d="m6 9 6 6 6-6"/);
  const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
  assert.match(css,/\.card-list-header\s*\{[^}]*width: 100%[^}]*padding: 20px 24px/);
  assert.match(css,/\.card-list-toggle\.open\s*\{\s*transform: rotate\(180deg\)/);
  assert.equal(listHeader.getAttribute('aria-expanded'),'false');
  assert.equal(elements['card-list-body'].classList.contains('hidden'),true);
  run('toggleCardList()');
  assert.equal(listHeader.getAttribute('aria-expanded'),'true');
  assert.equal(elements['card-list-body'].classList.contains('hidden'),false);
  assert.equal(elements['card-list-toggle'].classList.contains('open'),true);
  run('toggleCardList()');
  assert.equal(listHeader.getAttribute('aria-expanded'),'false');
  assert.equal(elements['card-list-body'].classList.contains('hidden'),true);
  assert.equal(elements['card-list-toggle'].classList.contains('open'),false);
});
test('fourth and fifth results are compact, show net rates, and do not alter detailed top three',()=>{
  const render=(rewards)=>{
    const data=rewards.map((v,i)=>({
      card:{card_id:'test_'+i,card_name:'測試卡'+(i+1),bank:'測試銀行'},
      netRewardTWD:v,amountTWD:1000,effectiveRate:v/1000,
      ruleDetails:[{rule:{rate:0.1}}],fxFee:15,
      notes:[{type:'action',text:'詳細條件'+(i+1)}],needsPlanSwitch:false
    }));
    const ctx={merchant:'測試消費',payments:['physical_card']};
    run("(()=>{const rows="+JSON.stringify(data)+";renderResults(rows.slice(0,3),"+JSON.stringify(ctx)+",1000,rows);})()");
    return elements.results.innerHTML;
  };
  const baseline=render([100,80,60]);
  const expanded=render([100,80,60,45,25,10]);
  assert.equal(expanded.split('<div class="compact-results">')[0],baseline.split('<div class="best-rec">')[0]);
  assert.equal((expanded.match(/class="card-result rank-/g)||[]).length,3);
  assert.equal((expanded.match(/class="compact-result"/g)||[]).length,2);
  assert.match(expanded,/<div class="compact-rank">#4<\/div>[\s\S]*?測試卡4[\s\S]*?NT\$ 45[\s\S]*?實質回饋率 4\.50%/);
  assert.match(expanded,/<div class="compact-rank">#5<\/div>[\s\S]*?測試卡5[\s\S]*?NT\$ 25[\s\S]*?實質回饋率 2\.50%/);
  assert.doesNotMatch(expanded,/詳細條件4|詳細條件5|測試卡6/);
  assert.equal(expanded.split('<div class="best-rec">')[1],baseline.split('<div class="best-rec">')[1]);
  const one=render([100,80,60,45,0,0]);
  assert.equal((one.match(/class="compact-result"/g)||[]).length,1);
  assert.doesNotMatch(one,/class="compact-rank">#5/);
  assert.doesNotMatch(render([100,80,60,0,0]),/class="compact-results"/);
  const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
  assert.match(css,/\.compact-results\s*\{\s*display: grid;\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
});

test('confirmed merchant aliases deduplicate by card ID and remain searchable',()=>{
  const day='2027-01-01';
  const lookup=q=>run("searchMerchants("+JSON.stringify(q)+","+JSON.stringify(day)+")");
  for(const q of ['Pokémon Center','Pokemon Center','寶可夢中心','Pokemon','寶可夢']){
    const rows=lookup(q);
    assert.equal(rows.length,1,q);
    assert.equal(rows[0][0],'Pokémon Center',q);
    assert.equal(rows[0][1].length,1,q);
  }
  for(const [q,name,count] of [['KKDAY','KKday',3],['Foodpanda','foodpanda',3],['APP Store','App Store',2],['Adidas','adidas',1]]){
    const rows=lookup(q);
    assert.equal(rows[0][0],name,q);assert.equal(rows[0][1].length,count,q);
  }
  assert.equal(lookup('鬼塚虎')[0][0],'Onitsuka Tiger');
  assert.equal(lookup('新世界免稅店 SHINSEGAE DUTY FREE')[0][0],'新世界免稅店');
  assert.equal(lookup('台灣中油-直營站')[0][0],'中油直營站');
  assert.equal(lookup('PChome')[0][0],'PChome 24h購物');
  assert.ok(lookup('LaLaport').some(r=>r[0]==='LaLaport南港'));
  assert.ok(lookup('LaLaport').some(r=>r[0]==='LaLaport台中'));
  assert.equal(lookup('ATT')[0][0],'ATT');
});
test('merchant aliases keep bank restrictions and distinct services',()=>{
  for(const name of ['Pokemon Center','Pokémon Center','寶可夢中心']){
    const ctx={country:'JP',currency:'JPY',channel:'offline',amount:1000,merchant:name,payments:['physical_card'],benefitDate:'2027-01-15'};
    const r=run("calcRewardForCard(CARDS.find(c=>c.card_id==='esun_kumamon_jpy'),"+JSON.stringify(ctx)+",1)");
    assert.ok(r.ruleDetails.some(d=>d.rule.rule_id==='kumamon_jp_specified_2027'),name);
  }
  assert.equal(cubeQuote('酷澎 Coupang','2027-01-15',{cubeTransactionType:'non_taiwan_merchant'}).netRewardTWD,3);
  assert.equal(cubeQuote('PChome 24h購物','2027-01-15',{cubeTransactionType:'stored_value'}).netRewardTWD,3);
  assert.equal(cubeQuote('車麻吉','2027-01-15',{cubeTransactionType:'charging'}).netRewardTWD,3);
  assert.equal(cubeQuote('中油直營站','2027-01-15',{channel:'offline'}).netRewardTWD,20);
  assert.equal(cubeQuote('LOPIA','2027-01-15',{country:'JP',channel:'online'}).ruleDetails.some(d=>d.rule.cube_specified),false);
  for(const [a,b] of [['Uber','Uber Eats'],['NOL','NOL World'],['NET','Netflix'],['LaLaport','LaLaport南港'],['全聯','大全聯'],['ATT','ATT 4 FUN']]) assert.equal(run("merchantMatches("+JSON.stringify(a)+","+JSON.stringify(b)+")"),false,a);
});


test('Richart Q1 coupon is opt-in in the actual calculate UI', () => {
  const oldDate = context.Date;
  try {
    context.Date = class extends Date { constructor(...args) { super(...(args.length ? args : ['2027-01-05T10:00:00+08:00'])); } };
    elements.country.value='TW'; elements.currency.value='TWD'; elements.amount.value='1000'; elements.merchant.value='餐廳';
    run('updatePaymentAvailability()');
    assert.equal(elements['richart-linepay-qualification'].hidden,false);
    paymentButtons.forEach(b=>b.classList.remove('active'));
    paymentButtons.find(b=>b.dataset.val==='line_pay').classList.add('active');
    elements['richart-linepay-qualified'].checked=false;
    run('calculate()');
    const before=elements.results.innerHTML;
    elements['richart-linepay-qualified'].checked=true;
    run('calculate()');
    assert.notEqual(elements.results.innerHTML,before);
    assert.match(elements.results.innerHTML,/領券/);
    elements.country.value='JP';run('updatePaymentAvailability()');
    assert.equal(elements['richart-linepay-qualified'].checked,false);
    assert.equal(elements['richart-linepay-qualified'].disabled,true);
  } finally { context.Date=oldDate; }
});


test('unused payments remain hidden, PX Pay only appears at eligible supermarkets', () => {
  assert.doesNotMatch(html,/data-val="(?:my_famipay|formosa_pay)"/);
  elements.country.value='TW';
  for (const merchant of ['全聯','全聯福利中心','大全聯','餐廳','全家','']) {
    elements.merchant.value=merchant;
    run('updatePaymentAvailability()');
    const px=paymentButtons.find(b=>b.dataset.val==='pxpay');
    assert.equal(px.hidden,!['全聯','全聯福利中心','大全聯'].includes(merchant),merchant);
  }
  for (const merchant of ['全家','台塑石油加油站','全聯','餐廳']) {
    const result=run(`calcWithBestPayment(CARDS.find(c=>c.card_id==='cathay_cube'),{
      amount:1000,currency:'TWD',country:'TW',channel:'offline',merchant:${JSON.stringify(merchant)},
      benefitDate:'2027-03-01',payments:null
    },1)`);
    assert.ok(!['my_famipay','formosa_pay'].includes(result.suggestedPayment),merchant);
  }
  assert.equal(cubeQuote('全家','2027-03-01',{country:'JP',channel:'offline',payments:['my_famipay']}).paymentIneligible,true);
});
