// 信用卡回饋助理 — 計算邏輯與 UI
// 卡片資料請編輯 cards.js


// ============================================================
// ============================================================
// Helpers
// ============================================================
// Confirmed display aliases; preserve bank merchant lists and transaction conditions.
const MERCHANT_ALIAS_GROUPS = [
  [
    "7-11",
    "7-ELEVEN",
    "7eleven",
    "7 eleven"
  ],
  [
    "蝦皮",
    "蝦皮購物"
  ],
  [
    "全家",
    "全家便利商店"
  ],
  [
    "Pokémon Center",
    "Pokemon Center",
    "寶可夢中心"
  ],
  [
    "Onitsuka Tiger",
    "鬼塚虎"
  ],
  [
    "KKday",
    "KKDAY"
  ],
  [
    "App Store",
    "APP Store"
  ],
  [
    "foodpanda",
    "Foodpanda"
  ],
  [
    "yoxi",
    "Yoxi"
  ],
  [
    "adidas",
    "Adidas"
  ],
  [
    "% Arabica",
    "%Arabica"
  ],
  [
    "OPENTIX 兩廳院文化生活",
    "OPENTIX兩廳院文化生活"
  ],
  [
    "酷澎 Coupang",
    "Coupang 酷澎",
    "酷澎(Coupang)",
    "酷澎",
    "Coupang 酷澎(台灣)"
  ],
  [
    "新世界免稅店",
    "新世界免稅店 SHINSEGAE DUTY FREE"
  ],
  [
    "IKEA",
    "IKEA 宜家家居"
  ],
  [
    "momo",
    "momo購物網"
  ],
  [
    "Hotels.com",
    "Hotels"
  ],
  [
    "易遊網",
    "ezTravel易遊網"
  ],
  [
    "日本環球影城 USJ",
    "大阪環球影城",
    "日本環球影城",
    "USJ"
  ],
  [
    "三創生活園區",
    "三創生活"
  ],
  [
    "超核心健身中心",
    "超核心"
  ],
  [
    "雄獅旅遊",
    "雄獅旅行社"
  ],
  [
    "高鐵",
    "台灣高鐵"
  ],
  [
    "萊爾富",
    "萊爾富便利商店"
  ],
  [
    "中油直營站",
    "中油直營",
    "台灣中油 直營站",
    "台灣中油-直營站"
  ],
  [
    "EVOASIS",
    "源點EVOASIS"
  ],
  [
    "EVALUE",
    "華城電能EVALUE"
  ],
  [
    "車麻吉",
    "Autopass(車麻吉)"
  ],
  [
    "LOPIA",
    "LOPIA台灣"
  ],
  [
    "遠東SOGO",
    "遠東SOGO百貨"
  ],
  [
    "新光三越",
    "新光三越(含skm pay)"
  ],
  [
    "Big City 遠東巨城",
    "遠東巨城",
    "Big City遠東巨城購物中心"
  ],
  [
    "誠品生活",
    "誠品生活(含線上)"
  ],
  [
    "PChome 24h購物",
    "PChome"
  ],
  [
    "SKM Park",
    "SKM Park Outlets"
  ]
];

function merchantKey(value) {
  return String(value || '').normalize('NFKC').trim().toLowerCase();
}
const MERCHANT_ALIAS_INDEX = new Map();
for (const names of MERCHANT_ALIAS_GROUPS) {
  for (const name of names) MERCHANT_ALIAS_INDEX.set(merchantKey(name), names[0]);
}
function normMerchant(str) {
  const key = merchantKey(str);
  return merchantKey(MERCHANT_ALIAS_INDEX.get(key) || key);
}
function getMerchantDisplayName(str) {
  return MERCHANT_ALIAS_INDEX.get(merchantKey(str)) || str;
}
function merchantSearchKey(str) {
  return merchantKey(str).normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,'');
}
function getMerchantSearchNames(display) {
  return MERCHANT_ALIAS_GROUPS.find(names => merchantKey(names[0]) === merchantKey(display)) || [display];
}
// Keep distinct services separate in the legacy substring matcher.
const DISTINCT_MERCHANT_PAIRS = [
  ['uber','uber eats'],['nol','nol world'],['net','netflix'],
  ['全聯','大全聯'],['全支付','全支付國內合作通路'],
  ['apple 直營','app store'],['apple 直營','apple 媒體服務'],['app store','apple 媒體服務'],
  ['lalaport','lalaport南港'],['lalaport','lalaport台中'],['lalaport','mitsui shopping park lalaport(南港/台中)'],
  ['lalaport','mitsui shopping park lalaport 南港'],['lalaport','mitsui shopping park lalaport 台中'],
  ['att','att 4 fun']
];
function merchantMatches(left, right, exact = false) {
  const l=normMerchant(left), r=normMerchant(right);
  if(!l || !r) return false;
  if(l===r) return true;
  if(exact || DISTINCT_MERCHANT_PAIRS.some(([x,y])=>(l===x&&r===y)||(l===y&&r===x))) return false;
  // Retain original substring behavior without inventing broader matches from aliases.
  const rawL=merchantKey(left),rawR=merchantKey(right);
  return rawL.includes(rawR)||rawR.includes(rawL);
}

// Count unique card IDs, not occurrences or aliases.
function getAllMerchants(date = new Date()) {
  const index = new Map();
  for (const original of CARDS) {
    const card = cardForBenefitDate(original,date);
    if (!card.merchant_groups || card.cube_expired) continue;
    for (const [group,merchants] of Object.entries(card.merchant_groups)) {
      if(group.startsWith('cube_base_')||group==='cube_never_reward'||group==='cube_insurance') continue;
      if(card.card_id==='taishin_richart' && group.startsWith('chill_')) {
        const day=taipeiBenefitDate(date);
        if((group.endsWith('_2027') && (day<'2027-01-01'||day>'2027-03-31')) ||
           (!group.endsWith('_2027') && day>'2026-12-31')) continue;
      }
      for (const merchant of merchants) {
        const display = getMerchantDisplayName(merchant);
        if (!index.has(display)) index.set(display,new Map());
        index.get(display).set(card.card_id,card.card_name);
      }
    }
  }
  return Object.fromEntries([...index].map(([name,cards])=>[name,[...cards.values()]]));
}
function searchMerchants(query, date = new Date()) {
  const key=merchantSearchKey(query);
  if(!key) return [];
  return Object.entries(getAllMerchants(date)).map(([name,cards],i)=>{
    const keys=getMerchantSearchNames(name).map(merchantSearchKey);
    const rank=keys.includes(key)?0:keys.some(k=>k.startsWith(key))?1:keys.some(k=>k.includes(key))?2:3;
    return {name,cards,rank,i};
  }).filter(x=>x.rank<3).sort((x,y)=>x.rank-y.rank||x.i-y.i).map(({name,cards})=>[name,cards]);
}

// Keep the buttons and automatic recommendations on the same country policy.
const PAYMENTS_BY_COUNTRY = {
  TW: ['line_pay', 'apple_pay', 'physical_card', 'taishin_pay', 'fullpay', 'allpay', 'pxpay', 'jkopay'],
  JP: ['line_pay', 'apple_pay', 'physical_card', 'taishin_pay_plus', 'paypay'],
  KR: ['line_pay', 'apple_pay', 'physical_card', 'taishin_pay_plus'],
};
function isPaymentAvailableInCountry(pm, country) {
  return (PAYMENTS_BY_COUNTRY[country] || ['apple_pay', 'physical_card']).includes(pm);
}

// Removed UI options must never appear in automatic recommendations. Keep the
// explicitly selected bank-rule calculation available for internal verification.
function isPaymentCalculableInCountry(pm, country) {
  return isPaymentAvailableInCountry(pm, country) ||
    (country === 'TW' && ['my_famipay', 'formosa_pay'].includes(pm));
}

function isPXPayMerchant(merchant) {
  return ['全聯','全聯福利中心','大全聯'].includes((merchant || '').trim());
}

function isPaymentAllowed(pm, merchant, card) {
  if (pm === 'pxpay' && !isPXPayMerchant(merchant)) return false;
  if (pm === 'jkopay') return ['esun_kumamon_jpy', 'esun_ubear'].includes(card.card_id);
  if(pm==='my_famipay'||pm==='formosa_pay') {
    return card.cube_version==='2027-h1'&&!card.cube_expired&&Boolean(merchant)&&merchantInGroup(merchant,card,pm==='my_famipay'?'cube_family':'cube_formosa_fuel');
  }
  if(pm==='allpay' && card.card_id==='esun_ubear') return Boolean(merchant);
  if(pm==='allpay'||pm==='pxpay') {
    if(card.cube_version!=='2027-h1'||card.cube_expired) return false;
    return Boolean(merchant)&&merchantInGroup(merchant,card,pm==='allpay'?'cube_allpay':'cube_pxpay');
  }
  if (!merchant) return true;
  const restrictions = card.merchant_payment_restrictions || {};
  for (const [key, rules] of Object.entries(restrictions)) {
    if (merchantMatches(merchant, key)) {
      if (!(pm in rules)) return true;
      return rules[pm].includes(card.bank);
    }
  }
  return true;
}

function merchantInGroup(merchant, card, groupKey) {
  const groups = card.merchant_groups || {};
  const list = groups[groupKey] || [];
  return list.some(m => merchantMatches(merchant,m,Boolean(card.cube_version)));
}

function scopeMatches(scope, ctx, card) {
  if (scope.currency && ctx.currency !== scope.currency) return false;
  if (scope.kumamon_korea_qualified && !ctx.kumamonKoreaQualified) return false;
  // country
  if (scope.country && scope.country !== 'ANY') {
    if (ctx.country !== scope.country) return false;
  }
  // foreign
  if (scope.foreign !== undefined) {
    const isForeign = ctx.country !== 'TW';
    if (scope.foreign !== isForeign) return false;
  }
  // foreign currency (independent from purchase location)
  if (scope.foreign_currency !== undefined) {
    const isForeignCurrency = ctx.currency !== 'TWD';
    if (scope.foreign_currency !== isForeignCurrency) return false;
  }
  // channel
  if (scope.channel && scope.channel.length > 0) {
    if (!scope.channel.includes(ctx.channel)) return false;
  }
  // country_in
  if (scope.country_in) {
    if (!scope.country_in.includes(ctx.country)) return false;
  }
  // Use _allowedPayments (filtered by merchant restrictions) if available
  const effPay = ctx._allowedPayments !== undefined ? ctx._allowedPayments : ctx.payments;
  if (scope.payment_method_not_in && effPay?.some(p => scope.payment_method_not_in.includes(p))) return false;
  // payment_method (single — exact match required)
  if (scope.payment_method) {
    if (!effPay || !effPay.includes(scope.payment_method)) return false;
  }
  // payment_method_in — ctx must include at least one from list
  if (scope.payment_method_in) {
    if (!effPay || !effPay.some(p => scope.payment_method_in.includes(p))) return false;
  }
  if (scope.merchant_exact && normMerchant(ctx.merchant || '') !== normMerchant(scope.merchant_exact)) return false;
  // merchant_group
  if (scope.merchant_group) {
    if (!ctx.merchant) return false;
    if (!merchantInGroup(ctx.merchant, card, scope.merchant_group)) return false;
  }
  // merchant_group_in — merchant must match at least one group
  if (scope.merchant_group_in) {
    if (!ctx.merchant) return false;
    const matched = scope.merchant_group_in.some(gk => merchantInGroup(ctx.merchant, card, gk));
    if (!matched) return false;
  }
  if(scope.merchant_group_not && ctx.merchant && merchantInGroup(ctx.merchant,card,scope.merchant_group_not)) return false;
  if(scope.merchant_group_not_in && ctx.merchant && scope.merchant_group_not_in.some(g=>merchantInGroup(ctx.merchant,card,g))) return false;
  // requires_plan_switch — needs merchant to match a plan group AND payment to be eligible
  // (this is handled by the merchant_group_in + payment_method_in checks above, so just pass)
  // weekday
  if (scope.weekday === 'weekend_or_holiday') {
    // No purchase-date input: do not assume eligibility for holiday-only bonuses.
    return false;
  }
  return true;
}

// Spending thresholds use the bonus rate, not the combined or net reward rate.
function getSpendingLimitNotes(ruleDetails) {
  const periods = { statement_cycle: '每帳單週期', calendar_month: '每月', quarter: '每季' };
  const groups = new Map();
  for (const { rule } of ruleDetails) {
    if (!rule.cap || !(rule.rate > 0)) continue;
    const key = rule.shared_cap_group || rule.rule_id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(rule);
  }
  if (!groups.size) return ruleDetails.length ? [{ type: 'info', text: '本次適用回饋：無刷卡金額上限' }] : [];
  const notes = [...groups.values()].map(rules => {
    const first = rules[0];
    const rate = rules.reduce((sum, rule) => sum + rule.rate, 0);
    const limit = first.cap.max_reward_twd / rate;
    const format = value => value.toLocaleString('zh-TW', { maximumFractionDigits: 2 });
    const labels = [...new Set(rules.map(rule => rule.display_name || (rule.description || '加碼回饋').split('（')[0]))].join('／');
    const period = periods[first.cap.period] || '活動期間';
    const shared = first.shared_cap_group ? '；與其他適用通路共用額度' : '';
    return { type: 'info', text: `${labels}：${period}回饋上限 NT$${format(first.cap.max_reward_twd)}；可刷金額約 NT$${format(limit)}${shared}` };
  });
  notes.push({ type: 'info', text: '可刷金額指用完完整回饋額度所需的消費金額，外幣以折合台幣計；未扣除本期已使用額度。' });
  if (ruleDetails.some(({ rule }) => !rule.cap)) {
    notes.push({ type: 'info', text: '有上限的加碼用完後，無上限的回饋仍繼續計算。' });
  }
  return notes;
}

function taipeiBenefitDate(date = new Date()) {
  return cubeTaiwanDate(date);
}

// Explicit non-general-consumption merchant exclusions; do not infer the acquiring platform.
function isEsunExcludedMerchant(merchant) {
  const name = (merchant || '').trim().toLowerCase().replace(/\s+/g, '');
  return /^(7[-–]?11|711|7[-–]?eleven|統一超商|全家(便利商店)?|familymart|萊爾富|hilife|ok(超商|便利商店|mart)?|全聯(福利中心|線上購)?|大全聯|pxmart|pxgo!?)(?:$|[（(]|門市|分店)/i.test(name)
    || /繳稅|稅款|稅費|政府規費|非一般消費|繳費平台|電子票證加值|電子支付儲值|水電瓦斯費|醫療費用|學費/.test(name);
}
function isJKOPayInPeriod(card, date) {
  return card.card_id === 'esun_ubear' ? date <= '2027-02-28' :
    card.card_id === 'esun_kumamon_jpy' && date >= '2027-01-01' && date <= '2027-03-31';
}
function calcRewardForCard(card, ctx, fxRate) {
  const benefitDate = taipeiBenefitDate(ctx.consumptionDate || ctx.transactionDate || ctx.benefitDate || new Date());
  card=cardForBenefitDate(card,benefitDate);
  // Pre-filter payments by merchant restrictions
  const _allowedPayments = ctx.payments
    ? ctx.payments.filter(pm => isPaymentCalculableInCountry(pm, ctx.country) && isPaymentAllowed(pm, ctx.merchant, card) && (pm !== 'jkopay' || isJKOPayInPeriod(card, benefitDate)))
    : null;
  if (ctx.payments && _allowedPayments.length === 0 && (ctx.merchant || ctx.payments.some(pm=>['allpay','pxpay','my_famipay','formosa_pay','jkopay'].includes(pm)))) {
    return {
      card,
      amountTWD: ctx.currency === 'TWD' ? ctx.amount : ctx.amount * fxRate,
      netRewardTWD: 0,
      effectiveRate: 0,
      ruleDetails: [],
      notes: [{ type: 'warning', text: '此通路不支援這張卡' }],
      paymentIneligible: true,
      needsPlanSwitch: false,
      fxFee: 0,
      usedPayments: ctx.payments,
    };
  }
  const effectiveCtx = { ...ctx, _allowedPayments };
  const cubeEligibility=card.cube_version?cubeTransactionEligibility(ctx,card):null;
  const amountTWD = ctx.currency === 'TWD'
    ? ctx.amount
    : ctx.amount * fxRate;

  // Foreign tx fee
  // CUBE common terms §19: TWD transactions may still be cross-border.
  const isForeign = ctx.country !== 'TW' || Boolean(card.cube_version && (ctx.currency !== 'TWD' || ctx.cubeCrossBorder || ctx.cubeTransactionType==='cross_border'));
  const feeWaiverByPayment = card.fee_waiver_by_payment || {};
  const paymentHasFeeWaiver = ctx.payments && ctx.payments.some(p => feeWaiverByPayment[p]);
  const fxFee = (isForeign && card.foreign_transaction_fee != null && !paymentHasFeeWaiver)
    ? card.foreign_transaction_fee * amountTWD : 0;

  // ctx.payments is an array of selected payment methods
  // Filter applicable rules
  const datedCard = ['esun_kumamon_jpy', 'esun_ubear', 'taishin_richart'].includes(card.card_id);
  const esunExcluded = card.bank === '玉山銀行' && ctx.country === 'TW' && isEsunExcludedMerchant(ctx.merchant);
  const isUBear = card.card_id === 'esun_ubear';
  const isRichart = card.card_id === 'taishin_richart';
  const ubearBonusExcluded = isUBear && /保費|保險/.test(ctx.merchant || '');
  const richartRetailExcluded = isRichart && ctx.country === 'TW' && /^(7-?11|7-eleven|全家|萊爾富|ok超商|全聯|大全聯)$/i.test(normMerchant(ctx.merchant || ''));
  const richartUnrewarded = isRichart && (/繳稅|稅款|稅費|政府規費|繳費平台|電子票證加值|電子支付儲值|醫療費用|學費/.test(ctx.merchant || '') || ctx.richartInstallment === true);
  const richartLimitKnown = Number.isFinite(ctx.richartCreditLimitTWD) && ctx.richartCreditLimitTWD >= 0 && Number.isFinite(ctx.richartSpecifiedSpendTWD) && ctx.richartSpecifiedSpendTWD >= 0;
  const richartEligibleAmount = richartLimitKnown ? Math.min(amountTWD,Math.max(0,ctx.richartCreditLimitTWD+300000-ctx.richartSpecifiedSpendTWD)) : amountTWD;
  const applicableRules=card.reward_rules.filter(r=>{
    if (datedCard && ((r.valid_from && r.valid_from > benefitDate) || (r.valid_until && r.valid_until < benefitDate))) return false;
    if (esunExcluded || (ubearBonusExcluded && r.exclusive_group === 'ubear_online_bonus')) return false;
    if (isUBear && r.exclusive_group === 'ubear_online_bonus' && ctx.channel === 'offline' && !(_allowedPayments || []).some(pm=>['line_pay','jkopay','allpay','fullpay'].includes(pm))) return false;
    if (isRichart) {
      if (richartUnrewarded) return false;
      if (r.rule_id === 'richart_linepay_coupon_2027' &&
          (ctx.richartLinePayCouponQualified !== true || richartRetailExcluded)) return false;
      if (r.exclusive_group === 'richart_plan_bonus') {
        const id=r.rule_id;
        const pm=_allowedPayments || [];
        if (id==='richart_payzhe_linepay_bonus_2pct' && (ctx.country!=='TW'||ctx.currency!=='TWD'||richartRetailExcluded)) return false;
        if (richartRetailExcluded && (/全聯|大全聯/.test(ctx.merchant || '') || !pm.includes('taishin_pay') || amountTWD>3000)) return false;
        if (id==='richart_wanlv_foreign_currency_bonus_3pct' && !pm.some(p=>['physical_card','apple_pay','taishin_pay'].includes(p))) return false;
        if (id.startsWith('richart_chill_') && !pm.some(p=>['physical_card','apple_pay','taishin_pay','line_pay'].includes(p))) return false;
        if (id.startsWith('richart_chill_') && id.endsWith('_2027') && ctx.channel === 'offline' && ctx.country !== 'TW') return false;
      }
    }
    if(card.cube_version){
      if(merchantInGroup(ctx.merchant,card,'cube_never_reward') || !cubeEligibility.general) return false;
      if(r.cube_specified && !cubeEligibility.specified) return false;
      if(r.scope?.plan==='fixed' && ctx.cubePlan!=='fixed') return false;
      // A specified plan is the final plan for the authorization day, not a per-transaction switch.
      if(r.cube_specified && ctx.cubePlan && ctx.cubePlan!=='auto' && r.scope?.plan!==ctx.cubePlan) return false;
      // Small-payment processing excludes general rewards; specified rewards still follow plan terms.
      if(r.cube_specified && ctx.cubeIneligibleAccount) return false;
      if((!r.cube_specified || r.scope?.plan==='fixed') && ctx.cubeSmallPayment) return false;
      if(r.cube_specified && (ctx.installment || ctx.cubeExcludedSpecified)) return false;
      if(ctx.cubeExcludedAllRewards || ctx.cubeIneligibleAccount) return false;
    }
    return scopeMatches(r.scope||{},effectiveCtx,card);
  });

  // Exclusive group handling: among same exclusive_group, keep max rate
  const exclusiveGroups = {};
  const nonExclusiveRules = [];
  for (const rule of applicableRules) {
    if (rule.exclusive_group) {
      if (!exclusiveGroups[rule.exclusive_group]) exclusiveGroups[rule.exclusive_group] = [];
      exclusiveGroups[rule.exclusive_group].push(rule);
    } else {
      nonExclusiveRules.push(rule);
    }
  }

  // Pick best from each exclusive group
  const chosenExclusive = Object.values(exclusiveGroups).map(rules =>
    rules.sort((a, b) => b.rate - a.rate ||
      // Prefer Chill's specific merchant label when another plan has the same rate.
      Number(b.scope?.plan === 'chill_shua') - Number(a.scope?.plan === 'chill_shua')
    )[0]
  );

  const allChosen = [...nonExclusiveRules, ...chosenExclusive];

  // If any non-stackable rule with priority >= 10, use that alone
  const highPriorityNonStack = allChosen.filter(r => r.stackable === false && (r.priority || 0) >= 10);
  let finalRules;
  if (highPriorityNonStack.length > 0) {
    finalRules = [highPriorityNonStack[0]];
  } else {
    finalRules = allChosen;
  }

  if (richartRetailExcluded && !finalRules.some(r=>r.exclusive_group==='richart_plan_bonus')) finalRules=[];

  // Calculate reward per rule
  let totalRewardTWD = 0;
  const ruleDetails = [];
  const sharedCapUsed = {}; // shared_cap_group -> amount used so far

  for (const rule of finalRules) {
    let reward = rule.rate * (isRichart && rule.exclusive_group==='richart_plan_bonus' ? richartEligibleAmount : amountTWD);

    if (rule.shared_cap_group && rule.cap) {
      // Shared cap: total across all rules in the group cannot exceed cap
      const used = sharedCapUsed[rule.shared_cap_group] || 0;
      const remaining = Math.max(0, rule.cap.max_reward_twd - used);
      reward = Math.min(reward, remaining);
      sharedCapUsed[rule.shared_cap_group] = used + reward;
    } else if (rule.cap) {
      reward = Math.min(reward, rule.cap.max_reward_twd);
    }

    if(card.cube_version&&rule.cube_specified){
      const extra=cubeTaiwanDate(ctx.consumptionDate||ctx.transactionDate||new Date())>='2027-03-01'?200000:500000;
      const limit=ctx.cubeCreditLimitTWD, spent=ctx.cubeMonthlySpecifiedSpendTWD;
      if(Number.isFinite(limit)&&limit>=0&&Number.isFinite(spent)&&spent>=0){
        const eligible=Math.min(amountTWD,Math.max(0,limit+extra-spent));
        const base=(ctx.cubeSmallPayment || merchantInGroup(ctx.merchant,card,'cube_base_excluded'))?0:0.003;
        reward=eligible*rule.rate+(amountTWD-eligible)*base;
      }
    }
    if(card.cube_version) reward=Math.round(reward);
    if(isUBear || rule.rule_id === 'richart_linepay_coupon_2027') reward=Math.floor(reward+1e-9);
    totalRewardTWD += reward;
    ruleDetails.push({ rule, rewardTWD: reward });
  }

  // Taishin describes a per-transaction points floor; keep detail and total consistent.
  if(isRichart && ruleDetails.length){
    const rounded=Math.floor(totalRewardTWD+1e-9);
    ruleDetails[ruleDetails.length-1].rewardTWD-=totalRewardTWD-rounded;
    totalRewardTWD=rounded;
  }
  const netRewardTWD = totalRewardTWD - fxFee;
  const effectiveRate = amountTWD > 0 ? (netRewardTWD / amountTWD) : 0;

  const needsPlanSwitch = finalRules.some(r => r.scope && r.scope.requires_plan_switch) && !(card.cube_version && ctx.cubePlan && ctx.cubePlan!=='auto');
  const planSwitchRules = finalRules.filter(r => r.scope && r.scope.requires_plan_switch);

  // Plan name lookup map
  const PLAN_NAMES = {
    tian_tian_shua: '天天刷', da_bi_shua: '大筆刷', hao_xiang_shua: '好饗刷',
    shu_qu_shua: '數趣刷', wan_lv_shua: '玩旅刷', pay_zhe_shua: 'Pay著刷',
    weekend_shua: '假日刷', chill_shua: 'Chill刷', play_digital: '玩數位', le_savor: '樂饗購',
    fun_travel: '趣旅行', selected: '集精選', formosa:'台塑家', allpay:'全支付', fixed:'固定回饋',
  };

  const cubeSpecified=card.cube_version&&finalRules.some(r=>r.cube_specified);
  const notes=cubeSpecified?[]:getSpendingLimitNotes(ruleDetails);
  if(isRichart && finalRules.some(r=>r.exclusive_group==='richart_plan_bonus')){
    const index=notes.findIndex(n=>n.text==='本次適用回饋：無刷卡金額上限');
    if(index>=0) notes.splice(index,1);
    notes.push({type:'info',text:'每期指定消費可刷金額：永久信用額度＋NT$300,000；切換刷與保費共用，超額僅計合格一般消費0.3%。'});
    if(!richartLimitKnown) notes.push({type:'info',text:'未輸入當期已用額度，暫按完整指定消費額度估算。'});
    else notes.push({type:'info',text:'本期剩餘指定消費額度 NT$'+Math.max(0,ctx.richartCreditLimitTWD+300000-ctx.richartSpecifiedSpendTWD).toLocaleString('zh-TW')});
  }
  if(isRichart && benefitDate >= '2027-01-01' && benefitDate <= '2027-03-31' &&
      ctx.country === 'TW' && ctx.currency === 'TWD' && (_allowedPayments || []).includes('line_pay') && !richartRetailExcluded && !richartUnrewarded) {
    if(ctx.richartLinePayCouponQualified !== true) notes.push({type:'info',text:'LINE Pay 領券加碼0.7%未列入：須確認當月已領券、自扣及LINE個人化服務綁定。'});
    else notes.push({type:'info',text:'LINE Pay 領券加碼每月300點，按尚有完整額度及次月15日前入帳估算。'});
  }
  if (esunExcluded) notes.push({ type: 'warning', text: '玉山一般消費排除項目：本筆不提供回饋。' });
  if (ubearBonusExcluded) notes.push({ type: 'info', text: 'U Bear 保費不列入網路消費加碼；基本回饋仍須符合一般消費定義。' });
  if (card.card_id === 'esun_kumamon_jpy' && ctx.country === 'KR' && benefitDate >= '2027-01-01' && benefitDate <= '2027-03-31' && !ctx.kumamonKoreaQualified) {
    notes.push({ type: 'info', text: '韓國實體2.5%須另登錄且累積滿NT$6,666；未確認達標不列入試算。' });
  }
  if(cubeSpecified){
    const extra=cubeTaiwanDate(ctx.consumptionDate||ctx.transactionDate||new Date())>='2027-03-01'?200000:500000;
    const known=Number.isFinite(ctx.cubeCreditLimitTWD)&&ctx.cubeCreditLimitTWD>=0&&Number.isFinite(ctx.cubeMonthlySpecifiedSpendTWD)&&ctx.cubeMonthlySpecifiedSpendTWD>=0;
    notes.push({detailOnly:true,type:'info',text:'CUBE每月指定消費上限：消費日永久信用額度＋NT$'+extra.toLocaleString('zh-TW')+'；各方案共用'});
    if(extra===500000) notes.push({detailOnly:true,type:'warning',text:'2027年1–2月仍有月底信用額度檢核，本次只按消費日額度初估，非最終入帳回饋。'});
    notes.push({detailOnly:true,type:'info',text:'累計須包含所有方案及已超額的指定消費；退款應按原消費月份調整，不以退款月份扣減。'});
    if(!known) notes.push({detailOnly:true,type:'warning',text:'未填永久信用額度及本月已用指定消費，暫以全額符合上限估算；實際回饋可能較低。'});
    else notes.push({detailOnly:true,type:'info',text:'本月剩餘指定消費額度 NT$'+Math.max(0,ctx.cubeCreditLimitTWD+extra-ctx.cubeMonthlySpecifiedSpendTWD).toLocaleString('zh-TW')});
    if(ctx.cubePlan==='fixed') notes.push({type:'info',text:'依已選定固定回饋方案試算，不假設可每日切換。'});
  }
  if(card.cube_version && !card.cube_expired){
    if(cubeEligibility.conditions.length){
      for(const c of cubeEligibility.conditions) notes.push({type:'info',text:c.note});
      if(cubeEligibility.denied.length || !cubeEligibility.specified) notes.push({type:'warning',text:'本筆已知交易條件不符合指定加碼，依一般消費資格試算。'});
      else if(!ctx.cubeTransactionType || ctx.cubeTransactionType==='unknown') notes.push({detailOnly:true,type:'warning',text:'未確認交易類型，指定回饋為條件式估算，請確認上述限制。'});
    }
    notes.push({detailOnly:true,type:'info',text:'實際請款特店、MCC、商品及支付金流由銀行認定；無法辨識時不保證指定回饋。'});
    if(ctx.cubePlan && ctx.cubePlan!=='auto') notes.push({type:'info',text:'依授權日最終選定方案：'+(PLAN_NAMES[ctx.cubePlan]||ctx.cubePlan)+'；同日其他消費也適用該方案。'});
    else notes.push({detailOnly:true,type:'warning',text:'單筆最佳方案假設：每日限切換一次，當日零時起所有消費皆依當日最終方案計算；不代表同日可同時享多個方案。'});
    if(ctx.authorizationDate && ctx.consumptionDate && cubeTaiwanDate(ctx.authorizationDate)!==cubeTaiwanDate(ctx.consumptionDate)) notes.push({type:'warning',text:'授權日與消費日不同：方案依授權日，上限依消費日；請確認已輸入授權日最終方案，跨權益期間請向銀行確認。'});
    if(isForeign && ctx.country==='TW') notes.push({type:'info',text:'依外幣或跨境交易認定試算國外交易服務費；不因此認定為海外實體指定消費。'});
    if(merchantInGroup(ctx.merchant,card,'cube_insurance')) notes.push({type:'info',text:'合格保費0.3%；國泰人壽躉繳、投資型及利率變動型年金保費除外。'});
  }
  if(card.cube_expired) notes.push({type:'warning',text:'2027/6/30權益已屆期，尚未確認下一期，不以舊優惠試算。'});
  for (const label of new Set(finalRules.map(r => r.display_name).filter(Boolean))) {
    notes.push({ type: 'info', text: label });
  }
  if (ctx.country === 'KR' && _allowedPayments?.includes('taishin_pay_plus') &&
      ctx.merchant && merchantInGroup(ctx.merchant, card, 'taishin_pay_plus_kr')) {
    notes.push({ type: 'info', text: '韓國台新Pay+合作店家；請確認門市櫃台支援，實際受理依現場標示為準。' });
  }
  if (fxFee > 0) notes.push({ type: 'warning', text: `含海外手續費扣除 -${fxFee.toFixed(0)} TWD` });
  if (isForeign && paymentHasFeeWaiver) notes.push({ type: 'action', text: '本次支付方式免收 1.5% 國外交易服務費' });
  if (needsPlanSwitch) {
    // Collect all plan names from matched rules
    const planNames = new Set();
    for (const r of planSwitchRules) {
      const scope = r.scope || {};
      const plans = scope.plan_in || (scope.plan ? [scope.plan] : []);
      // Find which plan matched the merchant
      for (const p of plans) {
        const groupKey = p; // plan keys match merchant_group keys
        if (merchantInGroup(ctx.merchant, card, groupKey)) {
          planNames.add(PLAN_NAMES[p] || p);
        }
      }
      if (planNames.size === 0) {
        // fallback: show all plan options
        plans.forEach(p => planNames.add(PLAN_NAMES[p] || p));
      }
    }
    const planLabel = planNames.size > 0 ? [...planNames].join('／') : '對應方案';
    notes.push({ type: 'action', text: `需切換方案：${planLabel}` });
  }
  const cappedRules = finalRules.filter(r => {
    if (!r.cap) return false;
    const rd = ruleDetails.find(d => d.rule === r);
    return rd && r.rate * amountTWD > r.cap.max_reward_twd;
  });
  for (const r of cappedRules) {
    notes.push({ type: 'warning', text: `${(r.description || '此優惠').split('（')[0]} 已達上限 ${r.cap.max_reward_twd} TWD` });
  }

  return {
    card,
    amountTWD,
    netRewardTWD: Math.max(0, netRewardTWD),
    effectiveRate,
    ruleDetails,
    notes,
    needsPlanSwitch,
    fxFee,
    usedPayments: ctx.payments,
  };
}

// Try all supported payment combinations to find best result for a card
function calcWithBestPayment(card, ctx, fxRate) {
  card=cardForBenefitDate(card,ctx.consumptionDate||ctx.transactionDate||ctx.benefitDate||new Date());
  const supported = card.payment_dictionary
    ? Object.values(card.payment_dictionary).flat()
    : ['physical_card'];
  // Filter by merchant payment restrictions
  const uniquePayments = [...new Set(supported)].filter(pm =>
    isPaymentAvailableInCountry(pm, ctx.country) && isPaymentAllowed(pm, ctx.merchant, card) && (pm!=='jkopay'||isJKOPayInPeriod(card,taipeiBenefitDate(ctx.consumptionDate||ctx.transactionDate||ctx.benefitDate||new Date())))
  );
  if (ctx.merchant && uniquePayments.length === 0) {
    return {
      card,
      amountTWD: ctx.currency === 'TWD' ? ctx.amount : ctx.amount * fxRate,
      netRewardTWD: 0,
      effectiveRate: 0,
      ruleDetails: [],
      notes: [{ type: 'warning', text: '此通路不支援這張卡' }],
      needsPlanSwitch: false,
      fxFee: 0,
      usedPayments: null,
      suggestedPayment: null,
    };
  }
  let best = null;
  for (const pm of uniquePayments) {
    const result = calcRewardForCard(card, { ...ctx, payments: [pm] }, fxRate);
    if (!best || result.netRewardTWD > best.netRewardTWD) {
      best = { ...result, suggestedPayment: pm };
    }
  }
  if (ctx.payments && ctx.payments.length > 0) {
    const allowedSpecified = ctx.payments.filter(pm => isPaymentAvailableInCountry(pm, ctx.country) && isPaymentAllowed(pm, ctx.merchant, card));
    if (allowedSpecified.length > 0) {
      const result = calcRewardForCard(card, { ...ctx, payments: allowedSpecified }, fxRate);
      if (!best || result.netRewardTWD >= best.netRewardTWD) {
        best = { ...result, suggestedPayment: allowedSpecified[0] };
      }
    }
  }
  if (!best) {
    best = { ...calcRewardForCard(card, { ...ctx, payments: ['physical_card'] }, fxRate), suggestedPayment: 'physical_card' };
  }
  return best;
}

// ============================================================
// Payment display names
// ============================================================
const PAY_NAMES = {
  line_pay: 'LINE Pay',
  apple_pay: 'Apple Pay',
  physical_card: '實體卡',
  taishin_pay: '台新Pay',
  taishin_pay_plus: '台新Pay+',
  fullpay: '全盈+Pay',
  allpay:'全支付',
  pxpay:'PX Pay',
  my_famipay:'My FamiPay',
  formosa_pay:'台塑石油Pay',
  paypay: 'PayPay',
  jkopay: '街口支付',
};

function getPaymentActionText(result, paymentMethod) {
  const payName = PAY_NAMES[paymentMethod] || paymentMethod;
  const requiresApplePayForSport = result.card.card_id === 'sinopac_sport' && paymentMethod === 'apple_pay';
  return requiresApplePayForSport ? `必須使用 ${payName}` : `建議使用 ${payName}`;
}

// ============================================================
// UI helpers
// ============================================================
function setToggle(groupId, el) {
  document.querySelectorAll(`#${groupId} .toggle`).forEach(t => t.classList.remove('active'));
  el.classList.add('active');
}

function toggleMulti(el) {
  el.classList.toggle('active');
}

function getToggleVal(groupId) {
  const active = document.querySelector(`#${groupId} .toggle.active`);
  return active ? active.dataset.val : '';
}

function getMultiToggleVals(groupId) {
  return [...document.querySelectorAll(`#${groupId} .toggle.active`)].map(t => t.dataset.val);
}

// Fetch FX rate from open exchange rate API
async function fetchFxRate() {
  const currency = document.getElementById('currency').value;
  if (currency === 'TWD' || currency === 'OTHER') return;

  const btn = document.getElementById('fetch-rate-btn');
  const status = document.getElementById('fx-rate-status');
  btn.disabled = true;
  btn.textContent = '抓取中…';
  status.textContent = '';

  try {
    const code = currency.toLowerCase();
    const url = `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${code}.json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('網路錯誤');
    const data = await res.json();
    const rate = data[code]?.twd;
    if (!rate) throw new Error('找不到匯率');
    const rounded = Math.round(rate * 100) / 100;
    document.getElementById('fx-rate').value = rounded;
    const now = new Date();
    const timeStr = now.getHours().toString().padStart(2,'0') + ':' + now.getMinutes().toString().padStart(2,'0');
    status.textContent = `已更新 ${timeStr}`;
    status.style.color = 'var(--green)';
  } catch (e) {
    status.textContent = '抓取失敗，請手動輸入';
    status.style.color = 'var(--red)';
  } finally {
    btn.disabled = false;
    btn.textContent = '自動抓取';
  }
}

// Card list rendering
function renderCardList() {
  const body = document.getElementById('card-list-body');
  const countEl = document.getElementById('card-list-count');
  const today = new Date();
  today.setHours(0,0,0,0);

  countEl.textContent = CARDS.length;

  body.innerHTML = CARDS.map(original => {
    const card=cardForBenefitDate(original);
    const promoDates = [];

    // Card-level promo_until
    if (card.promo_until) {
      const expiry = new Date(card.promo_until);
      const daysLeft = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
      if (daysLeft >= 0) promoDates.push({ date: card.promo_until, daysLeft, label: '優惠活動' });
    }

    // Rule-level valid_until (only if different from card-level)
    card.reward_rules.filter(r => r.valid_until && r.valid_until !== card.promo_until && (!r.valid_from || r.valid_from <= taipeiBenefitDate(today))).forEach(r => {
      const expiry = new Date(r.valid_until);
      const daysLeft = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
      if (daysLeft >= 0) promoDates.push({ date: r.valid_until, daysLeft, label: r.display_name || r.description?.split('（')[0] || '限時優惠' });
    });

    const uniquePromoDates = promoDates.filter((promo, index, all) =>
      all.findIndex(other => other.date === promo.date && other.label === promo.label) === index
    );
    const promos = uniquePromoDates.map(({ date, daysLeft, label }) => {
      const dateStr = date.slice(5).replace('-', '/');
      const text = daysLeft <= 30
        ? `⚠ ${label}剩 ${daysLeft} 天（至 ${dateStr}）`
        : `✓ ${label}至 ${dateStr}`;
      const cls = daysLeft <= 30 ? 'expiring-soon' : 'active';
      return `<span class="promo-tag ${cls}">${text}</span>`;
    });

    return `
      <div class="card-chip">
        <div class="card-chip-name" title="${card.card_name}">${card.card_name}</div>
        <div class="card-chip-bank">${card.bank} · ${card.card_network}</div>
        ${promos.length ? `<div class="card-chip-promos">${promos.join('')}</div>` : ''}
      </div>`;
  }).join('');
}

function toggleCardList() {
  const body = document.getElementById('card-list-body');
  const toggle = document.getElementById('card-list-toggle');
  const header = document.getElementById('card-list-header');
  const expanded = header.getAttribute('aria-expanded') !== 'true';
  body.classList.toggle('hidden', !expanded);
  toggle.classList.toggle('open', expanded);
  header.setAttribute('aria-expanded', String(expanded));
}

function updatePaymentAvailability() {
  const country = document.getElementById('country').value;
  const koreaQualification = document.getElementById('kumamon-korea-qualification');
  const koreaCheckbox = document.getElementById('kumamon-korea-qualified');
  const isKorea = country === 'KR';
  koreaQualification.hidden = !isKorea;
  koreaQualification.style.display = isKorea ? '' : 'none';
  koreaCheckbox.disabled = !isKorea;
  if (!isKorea) koreaCheckbox.checked = false;
  const couponField = document.getElementById('richart-linepay-qualification');
  const couponCheckbox = document.getElementById('richart-linepay-qualified');
  const date = taipeiBenefitDate();
  const showCoupon = country === 'TW' && date >= '2027-01-01' && date <= '2027-03-31';
  couponField.hidden = !showCoupon;
  couponField.style.display = showCoupon ? '' : 'none';
  couponCheckbox.disabled = !showCoupon;
  if (!showCoupon) couponCheckbox.checked = false;
  document.querySelectorAll('#payment-group .toggle').forEach(button => {
    const available = isPaymentAvailableInCountry(button.dataset.val, country) &&
      (button.dataset.val !== 'pxpay' || isPXPayMerchant(document.getElementById('merchant').value));
    button.hidden = !available;
    button.disabled = !available;
    if (!available) button.classList.remove('active');
  });
  // A ranking calculated for the previous country is no longer applicable.
  document.getElementById('results').innerHTML = '<div class="empty-state"><div class="empty-text">輸入消費情境後點擊計算<br>即可看到持有卡片的回饋排名</div></div>';
}
document.getElementById('country').addEventListener('change', updatePaymentAvailability);
updatePaymentAvailability();
renderCardList();

// Currency FX row
document.getElementById('currency').addEventListener('change', function() {
  const fxRow = document.getElementById('fx-row');
  const label = document.getElementById('fx-currency-label');
  if (this.value !== 'TWD') {
    fxRow.style.display = 'flex';
    label.textContent = this.value;
  } else {
    fxRow.style.display = 'none';
  }
});

// Autocomplete
const merchantInput = document.getElementById('merchant');
const autocompleteList = document.getElementById('autocomplete-list');

merchantInput.addEventListener('input', function() {
  updatePaymentAvailability();
  const val = this.value.trim().toLowerCase();
  if (!val) { autocompleteList.classList.remove('visible'); return; }
  const matches = searchMerchants(val).slice(0, 8);
  if (matches.length === 0) { autocompleteList.classList.remove('visible'); return; }
  autocompleteList.innerHTML = matches.map(([m, cards]) =>
    `<div class="autocomplete-item" onclick="selectMerchant('${m.replace(/'/g, "\\'")}')">
      <span>${m}</span>
      <span class="autocomplete-tag">${cards.length} 張卡有優惠</span>
    </div>`
  ).join('');
  autocompleteList.classList.add('visible');
});

document.addEventListener('click', e => {
  if (!e.target.closest('.merchant-input-wrap')) autocompleteList.classList.remove('visible');
});

function selectMerchant(name) {
  merchantInput.value = name;
  updatePaymentAvailability();
  autocompleteList.classList.remove('visible');
}

// ============================================================
// Main calculate
// ============================================================
function calculate() {
  const amount = parseFloat(document.getElementById('amount').value);
  const currency = document.getElementById('currency').value;
  const merchant = document.getElementById('merchant').value.trim();
  const country = document.getElementById('country').value;
  const channel = getToggleVal('channel-group') || 'online';
  const specifiedPayments = getMultiToggleVals('payment-group')
    .filter(pm => isPaymentAvailableInCountry(pm, country) && (pm !== 'pxpay' || isPXPayMerchant(merchant))); // array, may be empty

  if (!amount || amount <= 0) {
    showError('請輸入有效的消費金額');
    return;
  }

  if (!merchant && specifiedPayments.length > 0 && specifiedPayments.every(pm => ['allpay','pxpay'].includes(pm))) {
    showError('請輸入消費商家，以確認全支付或 PX Pay 的適用回饋。');
    return;
  }
  let fxRate = 1;
  if (currency !== 'TWD') {
    fxRate = parseFloat(document.getElementById('fx-rate').value);
    if (!fxRate || fxRate <= 0) {
      showError(`請輸入 ${currency} 對台幣的即時匯率`);
      return;
    }
  }

  // Quick comparison assumes a qualifying purchase and unused CUBE allowance.
  // Detailed exclusions/limits remain available to calcRewardForCard and its tests.
  const ctx = { amount, currency, country, channel, merchant, payments: specifiedPayments.length > 0 ? specifiedPayments : null,
    kumamonKoreaQualified: country === 'KR' && document.getElementById('kumamon-korea-qualified')?.checked === true,
    richartLinePayCouponQualified: country === 'TW' && currency === 'TWD' && document.getElementById('richart-linepay-qualified')?.checked === true,
    cubePlan:'auto', cubeTransactionType:'unknown' };
  const amountTWD = currency === 'TWD' ? amount : amount * fxRate;

  // Calculate all cards
  const results = CARDS.map(card => {
    if (ctx.payments && ctx.payments.length > 0) {
      // Try each selected payment individually, return the best result
      let best = null;
      for (const pm of ctx.payments) {
        const r = calcRewardForCard(card, { ...ctx, payments: [pm] }, fxRate);
        if (r.paymentIneligible) continue;
        if (!best || r.netRewardTWD > best.netRewardTWD) {
          best = { ...r, suggestedPayment: pm };
        }
      }
      return best;
    } else {
      return calcWithBestPayment(card, ctx, fxRate);
    }
  });

  const eligibleResults = results.filter(r => r && !r.paymentIneligible);
  eligibleResults.sort((a, b) => b.netRewardTWD - a.netRewardTWD);
  if (!eligibleResults.length || eligibleResults[0].netRewardTWD <= 0) {
    showError(eligibleResults.length ? '目前沒有正回饋的信用卡，請確認消費條件。' : '目前沒有符合所選支付方式及商家條件的信用卡。');
    return;
  }
  const top3 = eligibleResults.slice(0, 3);
  renderResults(top3, ctx, amountTWD, eligibleResults);
}

function showError(msg) {
  document.getElementById('results').innerHTML = `<div class="error-box">⚠ ${msg}</div>`;
}

// Ranking cards show how to get the offer, not internal quota or audit diagnostics.
function getRankingNotes(result, ctx) {
  const original = result.notes || [];
  if (result.card.card_id !== 'cathay_cube') {
    if (!ctx.payments && result.suggestedPayment && result.suggestedPayment !== 'physical_card')
      return [...original, {type:'action',text:getPaymentActionText(result,result.suggestedPayment)}];
    return [...original];
  }
  const notes=original.filter(n=>!n.detailOnly&&n.text!=='本次適用回饋：無刷卡金額上限');
  const specified=result.ruleDetails.some(d=>d.rule.cube_specified);
  if(result.card.cube_version==='2027-h1' && specified){
    const pm=result.suggestedPayment || (result.usedPayments?.length===1?result.usedPayments[0]:null);
    if(pm)notes.push({type:'action',text:pm==='physical_card'?'使用 CUBE 卡直接刷卡（線上直接輸入卡號亦可）':'使用 '+(PAY_NAMES[pm]||pm)+' 付款'});
    if(result.needsPlanSwitch)notes.push({type:'info',text:'每日限切換一次，同日消費皆依當日最終方案。'});
    notes.push({type:'info',text:'限合格指定消費；特店分期、禮品、代收代售及禮券不適用加碼。實際回饋依銀行交易認定。'});
  }else if(!ctx.payments&&result.suggestedPayment&&result.suggestedPayment!=='physical_card'){
    notes.push({type:'action',text:getPaymentActionText(result,result.suggestedPayment)});
  }
  // Keep plan/payment actions above merchant conditions and warnings.
  return [...notes.filter(n=>n.type==='action'),...notes.filter(n=>n.type!=='action')];
}

function renderResults(top3, ctx, amountTWD, allResults = top3) {
  const rankLabels = ['#1 最佳', '#2 次選', '#3 備選'];
  const rankClasses = ['rank-1', 'rank-2', 'rank-3'];

  let html = `<div class="results-header">
    <span class="results-title">回饋排名</span>
    <span class="context-summary">${ctx.merchant || '一般消費'} · ${amountTWD.toFixed(0)} TWD</span>
  </div>`;

  for (let i = 0; i < top3.length; i++) {
    const r = top3[i];
    if (r.netRewardTWD <= 0 && i > 0) continue;

    // Rate breakdown pills
    const pills = r.ruleDetails.map((rd, idx) => {
      const pct = (rd.rule.rate * 100).toFixed(1);
      if (idx === 0) return `<span class="rate-pill main">${pct}%</span>`;
      return `<span class="rate-pill plus">+${pct}%</span>`;
    });
    if (r.fxFee > 0 && r.amountTWD > 0) {
      const feePct = (r.fxFee / r.amountTWD * 100).toFixed(1);
      pills.push(`<span class="rate-pill fee">-${feePct}% 手續費</span>`);
    }
    if (r.ruleDetails.length > 1 || r.fxFee > 0) {
      const totalRate = (r.effectiveRate * 100).toFixed(2);
      pills.push(`<span class="rate-pill total">= ${totalRate}%</span>`);
    }

    const notesHtml = getRankingNotes(r,ctx).map(n =>
      `<div class="note ${n.type}"><span class="note-icon">${n.type === 'warning' ? '⚠' : n.type === 'action' ? '→' : '·'}</span><span>${n.text}</span></div>`
    ).join('');

    html += `
    <div class="card-result ${rankClasses[i]}">
      <div class="rank-badge"></div>
      <div class="card-result-inner">
        <div class="card-header">
          <div class="card-info">
            <div class="rank-label">${rankLabels[i]}</div>
            <div class="card-name">${r.card.card_name}</div>
            <div class="card-bank">${r.card.bank}</div>
          </div>
          <div class="reward-amount">
            <div class="reward-value">NT$ ${Math.round(r.netRewardTWD)}</div>
            <div class="reward-label">預估回饋</div>
          </div>
        </div>
        <div class="rate-breakdown">${pills.join('')}</div>
        ${notesHtml ? `<div class="divider"></div><div class="card-notes">${notesHtml}</div>` : ''}
      </div>
    </div>`;
  }

  // Additional alternatives use the same sorted results, without changing the detailed top three.
  const compactCards = (allResults || []).slice(3, 5).map((r, index) => {
    if (!(r.netRewardTWD > 0)) return '';
    return `
    <div class="compact-result">
      <div class="compact-rank">#${index + 4}</div>
      <div class="compact-name">${r.card.card_name}</div>
      <div class="compact-reward">NT$ ${Math.round(r.netRewardTWD)}</div>
      <div class="compact-rate">實質回饋率 ${(r.effectiveRate * 100).toFixed(2)}%</div>
    </div>`;
  }).filter(Boolean);
  if (compactCards.length) {
    html += `<div class="compact-results">${compactCards.join('')}</div>`;
  }

  // Best recommendation sentence
  const best = top3[0];
  const bestPayName = (!ctx.payments && best.suggestedPayment) ? PAY_NAMES[best.suggestedPayment] || best.suggestedPayment : null;
  const requiresSpecificPayment = !ctx.payments && best.suggestedPayment && best.card.card_id === 'sinopac_sport' && best.suggestedPayment === 'apple_pay';
  const payTip = bestPayName && bestPayName !== '實體卡'
    ? `${requiresSpecificPayment ? '，必須使用' : '，使用'} <strong>${bestPayName}</strong>`
    : '';
  const planTip = best.needsPlanSwitch ? '（請記得切換對應方案）' : '';

  html += `<div class="best-rec">
    💡 建議刷 <strong>${best.card.card_name}</strong>${payTip}，可獲回饋 <strong>NT$${Math.round(best.netRewardTWD)}</strong>（約 ${(best.effectiveRate * 100).toFixed(2)}%）${planTip}。
    ${best.card.card_id!=='cathay_cube' && best.notes.some(n => n.type === 'warning') ? '<br><span style="color:var(--text2);font-size:12px">⚠ 部分規則已達上限，實際回饋以當期剩餘額度為準。</span>' : ''}
  </div>`;

  document.getElementById('results').innerHTML = html;
}
