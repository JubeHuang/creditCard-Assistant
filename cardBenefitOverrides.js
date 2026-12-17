// 尚待整併的個別權益更新及跨年度規則。
// 已整理的幣倍卡、Richart 2026 主規則位於 cards.js；此處保留星展、2027 與 U Bear 的增量更新。

// ===== HTML TEST: 星展傳說對決 2026 下半年 =====
(function applyAovTestOverrides() {
  const card = CARDS.find(card => card.card_id === "dbs_aov");
  if (!card) return;

  card.promo_until = "2026-12-31";

  for (const rule of card.reward_rules) {
    if (
      rule.rule_id === "aov_lifestyle_selected_bonus_9pct_cap500" ||
      rule.rule_id === "aov_overseas_offline_bonus_4pct_cap500"
    ) {
      rule.shared_cap_group = "aov_bonus_monthly_500";
    }
  }
})();

// 2027 announced benefits (verified 2026-12-15); preserve 2026 rules.
// https://www.esunbank.com/zh-tw/personal/credit-card/intro/bank-card/kumamon_card
// https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/future/ab46dfa7-5d88-11f1-b50f-0050568c09e3
(function apply2027KumamonRichartBenefits() {
  const k = CARDS.find(c => c.card_id === "esun_kumamon_jpy");
  if (k) {
    const q1 = { valid_from: "2027-01-01", valid_until: "2027-03-31" };
    k.promo_until = "2027-06-30";
    k.merchant_groups.kumamon_japan_specified_2027 = [...k.merchant_groups.kumamon_japan_specified,
      "PARCO", "atre", "LUMINE", "吉卜力公園", "Onitsuka Tiger", "鬼塚虎", "Pokémon Center", "Pokemon Center", "寶可夢中心", "LAWSON Ticket"];
    k.merchant_groups.kumamon_korea_specified_2027 = ["T-money", "Olive Young", "現代百貨", "樂天百貨", "樂天超市", "新世界免稅店"];
    k.merchant_groups.kumamon_korea_ticket_2027 = ["NOL World"];
    k.reward_rules = k.reward_rules.map(r => {
      if (r.rule_id === "kumamon_japan_2_5pct") return { ...r, scope: { ...r.scope, payment_method_not_in: ["paypay"] }, valid_until: "2027-06-30" };
      if (r.rule_id === "kumamon_domestic_0_5pct") return { ...r, valid_until: "2027-06-30" };
      if (r.rule_id === "kumamon_japan_specified_bonus_6pct_cap500") return { ...r, valid_until: "2026-12-31" };
      return r;
    });
    const bonus = (id, scope, description, extra = {}) => ({
      rule_id: id, scope, rate: 0.06, cap: { period: "statement_cycle", max_reward_twd: 400 },
      shared_cap_group: "kumamon_2027_specified_6pct", requires: { campaign_registered: true },
      stackable: true, priority: 2, ...q1, display_name: "台日韓指定商店加碼", description, ...extra
    });
    k.reward_rules.push(
      bonus("kumamon_jp_specified_2027", { country: "JP", merchant_group: "kumamon_japan_specified_2027", payment_method_not_in: ["paypay"] }, "日本指定商店 +6%（每期台日韓共用400元；需登錄）"),
      bonus("kumamon_kr_specified_2027", { country: "KR", merchant_group: "kumamon_korea_specified_2027", payment_method_in: ["physical_card", "apple_pay"] }, "韓國指定商店 +6%（每期共用400元；需登錄）"),
      bonus("kumamon_nol_2027", { country: "KR", channel: ["online"], merchant_group: "kumamon_korea_ticket_2027", payment_method: "physical_card" }, "NOL World官方線上購票6%（每期共用400元；需登錄）"),
      bonus("kumamon_jkopay_2027", { country: "TW", payment_method: "jkopay" }, "街口支付一般消費 +6%（每期共用400元；需登錄；超商及非一般消費排除）"),
      bonus("kumamon_paypay_2027", { country: "JP", payment_method: "paypay" }, "日本PayPay 6%（每期共用400元；需登錄；新台幣扣款，不疊加一般消費）", { stackable: false, priority: 10 }),
      { rule_id: "kumamon_kr_offline_2027", scope: { country: "KR", currency: "KRW", channel: ["offline"], kumamon_korea_qualified: true, merchant_group_not_in: ["kumamon_korea_ticket_2027"], payment_method_in: ["physical_card", "apple_pay"] },
        rate: 0.025, cap: null, stackable: true, priority: 1, ...q1,
        description: "韓國韓元實體消費2.5%（需另登錄且活動累積滿NT$6,666；2027年5月起回饋）" }
    );
  }
  const r = CARDS.find(c => c.card_id === "taishin_richart");
  if (r) {
    r.promo_until = "2027-12-31";
    r.reward_rules = r.reward_rules.map(x => ({ ...x, valid_until: x.valid_until || "2027-12-31" }));
    r.merchant_groups.richart_eligible_insurance = ["合格一次付清保費"];
    r.reward_rules.push({
      rule_id: "richart_insurance_2027", scope: { country: "TW", merchant_exact: "合格一次付清保費", payment_method: "physical_card" },
      rate: 0.01, cap: null, stackable: true, priority: 2, exclusive_group: "richart_plan_bonus",
      valid_from: "2027-01-01", valid_until: "2027-12-31",
      description: "合格國內一次付清保費加碼1%（含一般0.3%共1.3%；不含躉繳、投資型、彈性繳及0利率分期）"
    });
    // LINE Pay/全盈+Pay常態2.3%；2026年底領券加碼與Chill不延長。
  }
})();

// U Bear official benefits through 2027-02-28:
// https://event.esunbank.com.tw/credit/ubear/card.html
(function applyUBearJKOPay() {
  const card = CARDS.find(c => c.card_id === "esun_ubear");
  if (!card) return;
  card.payment_dictionary.supported_default = [...new Set([...card.payment_dictionary.supported_default, "line_pay", "jkopay"])];
  card.reward_rules = card.reward_rules.map(r => {
    if (r.rule_id === "ubear_mobile_pay_bonus_2pct_cap150") return {
      ...r, scope: { ...r.scope, payment_method_in: ["line_pay", "jkopay"], country: "TW" },
      shared_cap_group: "ubear_online_bonus", valid_until: "2027-02-28"
    };
    if (r.rule_id === "ubear_online_bonus_2pct_cap150") return {
      ...r, shared_cap_group: "ubear_online_bonus", valid_until: "2027-02-28"
    };
    return { ...r, valid_until: "2027-02-28" };
  });
})();
