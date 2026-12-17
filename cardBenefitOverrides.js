// 2026 下半年權益覆寫
// 此檔案用於逐張更新 cards.js 內既有卡片，全部卡片核對完成後可再合併回單一資料檔。

(function applyCardBenefitOverrides() {
  const card = CARDS.find(card => card.card_id === "sinopac_bibei_usd");
  if (!card) return;

  card.promo_until = "2026-12-31";

  card.merchant_groups = {
    ...card.merchant_groups,
    bibei_selected: [
      "SUICA",
      "PASMO",
      "ICOCA",
      "大國藥妝",
      "Sugi藥妝",
      "Rakuten",
      "Mercari",
      "Amazon",
      "iHerb",
      "Selfridges",
      "eBay",
      "淘寶",
      "Gmarket",
      "Olive Young",
      "航空公司",
      "旅行社",
      "Booking.com",
      "Agoda",
      "Hotels",
      "Expedia",
      "Trip.com",
      "Airbnb",
      "Klook",
      "KKDAY",
      "Trivago",
      "AsiaYo",
      "歐特儀松山機場停車"
    ],
    bibei_insurance: [
      "保費",
      "壽險",
      "產險"
    ]
  };

  card.reward_rules = [
    {
      rule_id: "bibei_domestic_base_1pct",
      scope: { country: "TW" },
      rate: 0.01,
      cap: null,
      stackable: true,
      priority: 1,
      description: "國內一般消費 1%（無上限）"
    },
    {
      rule_id: "bibei_foreign_base_2pct",
      scope: { foreign: true },
      rate: 0.02,
      cap: null,
      stackable: true,
      priority: 1,
      description: "國外一般消費 2%（無上限）"
    },
    {
      rule_id: "bibei_selected_bonus_4pct_cap800",
      scope: { merchant_group: "bibei_selected" },
      rate: 0.04,
      cap: {
        period: "statement_cycle",
        max_reward_twd: 800,
        cap_applies_to: "this_rule_only"
      },
      requires: { task_completed: true },
      shared_cap_group: "bibei_selected_4pct_bonus",
      exclusive_group: "bibei_selected_4pct",
      stackable: true,
      priority: 3,
      description: "精選通路加碼 +4%（每帳單週期上限 800；需完成指定任務）"
    },
    {
      rule_id: "bibei_foreign_offline_bonus_4pct_cap800",
      scope: {
        foreign: true,
        channel: ["offline"]
      },
      rate: 0.04,
      cap: {
        period: "statement_cycle",
        max_reward_twd: 800,
        cap_applies_to: "this_rule_only"
      },
      requires: { task_completed: true },
      shared_cap_group: "bibei_selected_4pct_bonus",
      exclusive_group: "bibei_selected_4pct",
      stackable: true,
      priority: 3,
      description: "國外實體一般消費加碼 +4%（每帳單週期上限 800；需完成指定任務）"
    },
    {
      rule_id: "bibei_insurance_1_2pct",
      scope: { merchant_group: "bibei_insurance" },
      rate: 0.012,
      cap: null,
      stackable: false,
      priority: 10,
      description: "保費 1.2% 現金回饋（無上限；不與一般消費回饋重複計算）"
    }
  ];
})();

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

// ===== HTML TEST: Richart Level 2 =====
(function applyRichartTestOverrides() {
  const card = CARDS.find(card => card.card_id === "taishin_richart");
  if (!card) return;

  card.merchant_groups = {
    ...card.merchant_groups,

    // 韓國台新Pay+合作店家：依官方列表與使用者提供的店家圖卡。
    // 此清單供搜尋；實際支付受理仍以門市櫃台標示為準，並非完整白名單。
    taishin_pay_plus_kr: [
      "GS25", "CU", "7-11", "emart24",
      "Paris Baguette", "南浦雪濃湯 Nampo Seolleongtang", "London Bagel Museum",
      "Tous les Jours", "Perment Bakeshop", "姊妹麵條 Sisters Noodle",
      "COMPOSE COFFEE", "A TWOSOME PLACE", "PASCUCCI", "MEGA COFFEE",
      "CAFE LAYERED", "TERAROSA", "Mammoth Coffee", "dal.komm COFFEE", "EDIYA COFFEE",
      "UNIQLO", "DAISO", "LOTTE Super", "新世界免稅店 SHINSEGAE DUTY FREE",
      "innisfree", "GS THE FRESH", "Hanaro Mart", "Galleria 百貨",
      "Delight Dermatology", "COVERNAT", "加勒比海灣 Caribbean Bay", "愛寶樂園 Everland", "MUSINSA"
    ],

    tian_tian_shua: [
      "萬家福", "樂家康", "大買家", "唐吉訶德", "LOPIA", "智生活",
      "臺鐵", "高鐵", "台灣大車隊", "LINEGO", "Yoxi", "Uber", "台灣Bolt",
      "中油直營", "全國加油", "全國特急電", "源點EVOASIS", "華城電能EVALUE",
      "USPACE", "Autopass(車麻吉)",
      "寶雅", "康是美", "屈臣氏", "杏一醫療", "大樹藥局", "丁丁藥局",
      "佑全保健藥妝", "健康人生藥局"
    ],

    tian_tian_shua_taishinpay_only: ["7-11", "全家"],

    da_bi_shua: [
      ...(card.merchant_groups.da_bi_shua || []).filter(m => m !== "漢神洲際"),
      "漢神洲際"
    ],

    wan_lv_shua: (card.merchant_groups.wan_lv_shua || [])
      .filter(m => !m.startsWith("海外消費(")),

    chill_10pct: [
      "詹記", "萬客什鍋", "海底撈", "屋馬", "茶六", "新村站著吃", "燒肉政宗",
      "碳佐麻里", "雞湯大叔", "gonna", "BRUN", "CAFE ACME", "The Antipodean",
      "貳樓", "樂子", "Fake Sober", "Draft Land", "臺虎精釀", "ABV", "Bar TCRC",
      "Bar Home", "Phowa", "MOONROCK",
      "50嵐", "得正", "五桐號", "龜記", "UG TEA", "叮哥", "CAFE!N", "%Arabica",
      "COMPOSE COFFEE", "台灣代駕", "Motodomo"
    ],

    chill_5pct: [
      "饗饗", "NAGOMI",
      "WEVERSE", "K-MONSTAR", "微樂客", "五大唱片", "仙女樹", "FANME", "NOL",
      "巴哈姆特", "BOOK WALKER", "Animate", "樂天KOBO", "Readmoo", "Netflix",
      "Disney+", "愛爾達",
      "好好生醫", "POPCARE", "營養師輕食", "VITABOX", "MYPROTEIN", "UrMart",
      "Anytime Fitness", "健身工廠", "World Gym", "超核心", "KX PILATES", "虎鐵", "17FIT",
      "Adidas", "New Balance", "PUMA", "Onitsuka Tiger", "Nike", "HOKA",
      "Salomon", "lululemon", "Pinkoi"
    ],

    chill_3_3pct: [
      "Apple 直營", "Studio A", "DJI", "Insta360", "GoPro",
      "蝦皮", "淘寶", "酷澎", "Uber Eats"
    ]
  };

  const level2 = { user_level: "level2", autopay_enabled: true };

  card.reward_rules = [
    {
      rule_id: "richart_base_0_3pct",
      scope: { channel: ["online", "offline"] },
      rate: 0.003,
      cap: null,
      stackable: true,
      priority: 1,
      description: "一般消費 0.3%（無上限）"
    },
    {
      rule_id: "richart_5plans_bonus_3pct",
      scope: {
        requires_plan_switch: true,
        plan_in: ["tian_tian_shua", "da_bi_shua", "hao_xiang_shua", "shu_qu_shua", "wan_lv_shua"],
        payment_method_in: ["physical_card", "taishin_pay", "apple_pay"],
        merchant_group_in: ["tian_tian_shua", "da_bi_shua", "hao_xiang_shua", "shu_qu_shua", "wan_lv_shua"]
      },
      rate: 0.03,
      cap: null,
      stackable: true,
      priority: 3,
      requires: level2,
      exclusive_group: "richart_plan_bonus",
      description: "五大方案指定通路加碼 +3.0%（與一般 0.3% 合計 3.3%；需切方案）"
    },
    {
      rule_id: "richart_tiantian_convenience_taishinpay_bonus_3pct",
      scope: {
        requires_plan_switch: true,
        plan: "tian_tian_shua",
        payment_method: "taishin_pay",
        merchant_group: "tian_tian_shua_taishinpay_only"
      },
      rate: 0.03,
      cap: null,
      stackable: true,
      priority: 3,
      requires: level2,
      exclusive_group: "richart_plan_bonus",
      description: "天天刷：7-11／全家使用台新Pay加碼 +3.0%（合計 3.3%；需切方案）"
    },
    {
      rule_id: "richart_wanlv_foreign_currency_bonus_3pct",
      scope: {
        requires_plan_switch: true,
        plan: "wan_lv_shua",
        foreign_currency: true
      },
      rate: 0.03,
      cap: null,
      stackable: true,
      priority: 3,
      requires: level2,
      exclusive_group: "richart_plan_bonus",
      description: "玩旅刷：外幣交易加碼 +3.0%（與一般 0.3% 合計 3.3%；需切方案）"
    },
    {
      rule_id: "richart_payzhe_taishinpay_bonus_3_5pct",
      scope: {
        plan: "pay_zhe_shua",
        payment_method: "taishin_pay",
        channel: ["online", "offline"]
      },
      rate: 0.035,
      cap: null,
      stackable: true,
      priority: 3,
      requires: level2,
      exclusive_group: "richart_plan_bonus",
      description: "Pay著刷：台新Pay加碼 +3.5%（與一般 0.3% 合計 3.8%；需切方案）"
    },
    {
      rule_id: "richart_payzhe_linepay_bonus_2pct",
      scope: {
        plan: "pay_zhe_shua",
        payment_method_in: ["line_pay", "fullpay"],
        channel: ["online", "offline"]
      },
      rate: 0.02,
      cap: null,
      stackable: true,
      priority: 3,
      requires: level2,
      exclusive_group: "richart_plan_bonus",
      description: "Pay著刷：LINE Pay／全盈+Pay加碼 +2.0%（與一般 0.3% 合計 2.3%；需切方案）"
    },
    {
      rule_id: "richart_payzhe_taishinpayplus_jpkr_bonus_3_5pct",
      scope: {
        plan: "pay_zhe_shua",
        payment_method: "taishin_pay_plus",
        country_in: ["JP", "KR"]
      },
      rate: 0.035,
      cap: null,
      stackable: true,
      priority: 4,
      requires: level2,
      exclusive_group: "richart_plan_bonus",
      description: "Pay著刷：台新Pay+ 日本／韓國加碼 +3.5%（與一般 0.3% 合計 3.8%；免 1.5% 國外交易服務費）"
    },
    {
      rule_id: "richart_weekend_shua_bonus_1_7pct",
      scope: {
        plan: "weekend_shua",
        country: "TW",
        weekday: "weekend_or_holiday",
        payment_method_in: [
          "physical_card", "taishin_pay", "apple_pay",
          "line_pay", "fullpay"
        ],
        channel: ["online", "offline"]
      },
      rate: 0.017,
      cap: null,
      stackable: true,
      priority: 3,
      requires: level2,
      exclusive_group: "richart_plan_bonus",
      description: "假日刷加碼 +1.7%（與一般 0.3% 合計 2.0%；需切方案）"
    },
    {
      rule_id: "richart_chill_10pct_total",
      scope: {
        requires_plan_switch: true,
        plan: "chill_shua",
        merchant_group: "chill_10pct"
      },
      rate: 0.097,
      cap: null,
      stackable: true,
      priority: 4,
      requires: level2,
      exclusive_group: "richart_plan_bonus",
      valid_until: "2026-12-31",
      display_name: "Chill刷指定通路加碼",
      description: "Chill刷指定通路加碼 +9.7%（與一般 0.3% 合計 10%；需切方案）"
    },
    {
      rule_id: "richart_chill_5pct_total",
      scope: {
        requires_plan_switch: true,
        plan: "chill_shua",
        merchant_group: "chill_5pct"
      },
      rate: 0.047,
      cap: null,
      stackable: true,
      priority: 4,
      requires: level2,
      exclusive_group: "richart_plan_bonus",
      valid_until: "2026-12-31",
      display_name: "Chill刷指定通路加碼",
      description: "Chill刷指定通路加碼 +4.7%（與一般 0.3% 合計 5%；需切方案）"
    },
    {
      rule_id: "richart_chill_3_3pct_total",
      scope: {
        requires_plan_switch: true,
        plan: "chill_shua",
        merchant_group: "chill_3_3pct"
      },
      rate: 0.03,
      cap: null,
      stackable: true,
      priority: 4,
      requires: level2,
      exclusive_group: "richart_plan_bonus",
      valid_until: "2026-12-31",
      display_name: "Chill刷指定通路加碼",
      description: "Chill刷指定通路加碼 +3.0%（與一般 0.3% 合計 3.3%；需切方案）"
    }
  ];

  card.fee_waiver_by_payment = {
    ...(card.fee_waiver_by_payment || {}),
    taishin_pay_plus: true
  };

  card.payment_dictionary = {
    supported_default: [
      "physical_card", "apple_pay",
      "line_pay", "fullpay", "taishin_pay", "taishin_pay_plus"
    ]
  };
})();

// CUBE 2027 H1 — cards.js 保留 2026 版。按臺灣日期選取權益。
// 2026-12-15 查核：https://www.cathay-cube.com.tw/cathaybk/personal/product/credit-card/cards/cube-list?tab=tab2
// 上限公告：https://www.cathay-cube.com.tw/cathaybk/personal/about/news/announcement/announcement/2026/1215
function cubeTaiwanDate(date = new Date()) {
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(date instanceof Date ? date.getTime() : date));
  const v = type => parts.find(p => p.type === type).value;
  return v('year')+'-'+v('month')+'-'+v('day');
}
const CUBE_2027_H1 = (() => {
  const groups = {
    play_digital:['ChatGPT','Perplexity','Notion','Canva','Claude','Cursor','Speak','Duolingo','Gamma','Gemini','Apple 媒體服務','Disney+','Netflix','Spotify','YouTube Premium','HBO Max','蝦皮購物','momo','momo購物網','PChome 24h購物','PChome','小樹購','Coupang 酷澎','酷澎','Coupang 酷澎(台灣)'],
    le_savor:['Uber Eats','foodpanda','國內餐飲','麥當勞','拉亞漢堡','% Arabica','黑沃咖啡','SUBWAY','50嵐','麻古茶坊','六扇門時尚湯鍋','八方雲集','康是美','屈臣氏','遠東SOGO百貨','遠東SOGO','遠東Garden City','新光三越','遠東百貨','台北101','BELLAVITA','微風廣場','統一時代台北店','誠品生活','ATT 4 FUN','京站','美麗華','NOKE忠泰樂生活','大葉高島屋','Mitsui Shopping Park LaLaport 南港','Mitsui Shopping Park LaLaport 台中','LaLaport南港','LaLaport台中','宏匯廣場','台茂購物中心','大江國際購物中心','Big City遠東巨城購物中心','中友百貨','廣三SOGO','南紡購物中心','耐斯廣場','夢時代','漢神百貨','漢神巨蛋','新月廣場','CITYLINK','秀泰生活','環球購物中心','太平洋百貨','華泰名品城','SKM Park','MITSUI OUTLET PARK 林口','MITSUI OUTLET PARK 台中港','MITSUI OUTLET PARK 台南'],
    fun_travel:['高鐵','台灣高鐵','Uber','Grab','yoxi','台灣大車隊','Klook','KKday','Agoda','Trip.com','ezTravel易遊網','易遊網','東京迪士尼樂園','東京華納兄弟哈利波特影城','大阪環球影城','USJ','中華航空','長榮航空','星宇航空','台灣虎航','國泰航空','樂桃航空','阿聯酋航空','酷航','捷星航空','日本航空','ANA全日空','亞洲航空','聯合航空','新加坡航空','越捷航空','大韓航空','達美航空','土耳其航空','卡達航空','法國航空','國泰飯店觀光事業','台灣萬豪國際集團酒店','晶華國際酒店集團','台灣洲際酒店集團','寒舍集團','雲朗觀光','煙波國際觀光集團','台灣長榮酒店','老爺酒店集團','虹夕諾雅 谷關','星野集團','全球迪士尼飯店','東橫INN','雄獅旅遊','雄獅旅行社','可樂旅遊','東南旅遊','五福旅遊','山富旅遊','鳳凰旅行社','Ezfly易飛網','永利旅行社','三賀旅行社'],
    cube_apple_transit:['SUICA','PASMO','ICOCA'],
    selected:['LOPIA台灣','LOPIA','台灣中油 直營站','台灣中油-直營站','U-POWER','EVOASIS','EVALUE','iCharging','車麻吉','uTagGo'],
    cube_family:['全家便利商店'],
    cube_formosa:['台塑石油加油站','台亞加油站','福懋加油站','統一速邁樂','統一速邁樂(限本島)加油站','台塑生醫','台塑生醫實體門市','長庚生技','長庚生技實體門市','台塑蔬菜','台塑蔬菜實體門市','台塑購物網'],
    cube_convenience:['7-ELEVEN','全家便利商店','萊爾富','萊爾富便利商店'],
    cube_allpay:['全聯福利中心','全聯','大全聯','全支付國內合作通路'],
    cube_pxpay:['全聯福利中心','全聯'],
    cube_never_reward:['稅款','學費','公用事業費用','路邊停車費','悠遊卡加值','一卡通加值','icash加值','eTag儲值','eTag智慧停車費','eToro','Wise','信用卡年費','信用卡利息','預借現金','帳單分期','通信貸款','餘額代償','公務機關費用','醫療費','電子化繳費','醫指付','國泰世華網銀繳費','CUBE App線上繳費','國泰人壽躉繳保費','國泰人壽投資型保費','國泰人壽利率變動型年金保費','代扣基金','國泰不動產租金代收','遠東SOGO貴賓廳消費','博弈交易'],
    cube_insurance:['保費','壽險','產險']
  };
  groups.cube_formosa_fuel=['台塑石油加油站','台亞加油站','福懋加油站','統一速邁樂','統一速邁樂(限本島)加油站'];
  groups.cube_base_excluded=[...groups.cube_convenience,...groups.cube_pxpay,'大全聯','OK便利商店','OK超商','麥當勞','拉亞漢堡','% Arabica','黑沃咖啡','SUBWAY','50嵐','麻古茶坊','六扇門時尚湯鍋','八方雲集',...groups.cube_never_reward];
  const direct=['physical_card','apple_pay'];
  const names={play_digital:'玩數位',le_savor:'樂饗購',fun_travel:'趣旅行',selected:'集精選',formosa:'台塑家',allpay:'全支付',fixed:'固定回饋'};
  const plan=(id,name,rate,scope,extra={})=>({
    rule_id:'cube_2027_'+id,scope:{requires_plan_switch:true,plan:name,...scope},rate,cap:null,stackable:false,priority:10,exclusive_group:'cube_2027_plan',cube_specified:true,description:names[name]+' 指定消費 '+(rate*100).toFixed(1)+'%（含一般回饋）',...extra
  });
  const rules=[{rule_id:'cube_2027_base',scope:{country:'ANY',channel:['online','offline'],merchant_group_not:'cube_base_excluded'},rate:0.003,cap:null,stackable:true,priority:1,description:'一般消費 0.3%（排除銀行不適用項目）'}];
  for (const [level,rate] of [['level1',0.02],['level2',0.03],['level3',0.033]]) {
    const make=(id,name,scope)=>plan(id+'_'+level,name,rate,scope,{requires:{user_level:level}});
    rules.push(
      make('digital','play_digital',{merchant_group:'play_digital',channel:['online'],payment_method_in:direct}),
      make('dining','le_savor',{merchant_group:'le_savor',country:'TW',payment_method_in:direct}),
      make('travel','fun_travel',{merchant_group:'fun_travel',payment_method_in:direct}),
      make('foreign','fun_travel',{foreign:true,channel:['offline'],payment_method_in:direct}),
      make('transit','fun_travel',{merchant_group:'cube_apple_transit',payment_method:'apple_pay'})
    );
  }
  rules.push(
    plan('selected','selected',0.02,{merchant_group:'selected',country:'TW',payment_method_in:direct}),
    plan('family','selected',0.02,{merchant_group:'cube_family',country:'TW',channel:['offline'],payment_method_in:[...direct,'my_famipay']}),
    plan('formosa','formosa',0.02,{merchant_group:'cube_formosa',country:'TW',payment_method_in:direct}),
    plan('formosa_fuel_pay','formosa',0.02,{merchant_group:'cube_formosa_fuel',country:'TW',payment_method:'formosa_pay'}),
    plan('convenience','formosa',0.02,{merchant_group:'cube_convenience',country:'TW',channel:['offline'],payment_method_in:direct}),
    plan('allpay','allpay',0.02,{merchant_group:'cube_allpay',country:'TW',payment_method:'allpay'}),
    plan('pxpay','allpay',0.02,{merchant_group:'cube_pxpay',country:'TW',channel:['offline'],payment_method:'pxpay'})
  );
  // 固定回饋不可視為每天自由切換；需使用者明確選定。
  const fixed=(id,rate,scope)=>({
    ...plan(id,'fixed',rate,{}),scope:{plan:'fixed',merchant_group_not_in:['cube_base_excluded','cube_insurance'],...scope},
    description:'固定回饋 '+(rate*100).toFixed(1)+'%（已選定方案）'
  });
  rules.push(fixed('fixed_general',0.012,{country:'ANY'}),fixed('fixed_foreign',0.025,{foreign:true,channel:['offline'],payment_method_in:direct}));
  return {groups,rules};
})();
function cardForBenefitDate(card,date=new Date()) {
  if (card.card_id!=='cathay_cube') return card;
  const day=cubeTaiwanDate(date);
  if(day<'2027-01-01') return card;
  const expired=day>'2027-06-30';
  return {...card,cube_version:'2027-h1',cube_expired:expired,promo_until:'2027-06-30',source_checked:'2026-12-17',
    merchant_groups:CUBE_2027_H1.groups,
    reward_rules:expired?[]:CUBE_2027_H1.rules.filter(r=>!r.requires||r.requires.user_level===(card.user_profile?.user_level||card.assumptions?.user_level)),
    payment_dictionary:{supported_default:['physical_card','apple_pay','line_pay','allpay','pxpay','my_famipay','formosa_pay']}
  };
}

// CUBE 2027 H1 — conditions visible in official page (2026-12-17), independent of optional ⓘ.
// Keep named merchant matching exact; transaction details are caller-provided, not guessed from MCC.
const CUBE_TRANSACTION_CONDITIONS = [
 {id:'pchome',merchants:['PChome','PChome 24h購物'],excluded:['stored_value','electronic_ticket'],note:'PChome：購買合格一般商品；儲值及電子票券不適用指定回饋。'},
 {id:'tree_shop',merchants:['小樹購'],excluded:['electronic_ticket'],note:'小樹購：購買合格商品，電子票券不適用指定回饋。'},
 {id:'coupang',merchants:['Coupang 酷澎','酷澎','Coupang 酷澎(台灣)'],country:'TW',excluded:['non_taiwan_merchant'],note:'酷澎僅台灣通路；請確認實際交易商家。'},
 {id:'department',merchants:['遠東SOGO百貨','遠東SOGO','遠東Garden City','新光三越','遠東百貨','台北101','BELLAVITA','微風廣場','統一時代台北店','誠品生活','ATT 4 FUN','京站','美麗華','NOKE忠泰樂生活','大葉高島屋','Mitsui Shopping Park LaLaport 南港','Mitsui Shopping Park LaLaport 台中','LaLaport南港','LaLaport台中','宏匯廣場','台茂購物中心','大江國際購物中心','Big City遠東巨城購物中心','中友百貨','廣三SOGO','南紡購物中心','耐斯廣場','夢時代','漢神百貨','漢神巨蛋','新月廣場','CITYLINK','秀泰生活','環球購物中心','太平洋百貨','華泰名品城','SKM Park','MITSUI OUTLET PARK 林口','MITSUI OUTLET PARK 台中港','MITSUI OUTLET PARK 台南'],excluded:['independent_counter','wrong_branch'],note:'百貨依刷卡簽單特店名稱及指定分店，獨立店中櫃不適用；統一時代台北店不含 DREAM PLAZA。'},
 {id:'dining',merchants:['國內餐飲','麥當勞','拉亞漢堡','% Arabica','黑沃咖啡','SUBWAY','50嵐','麻古茶坊','六扇門時尚湯鍋','八方雲集'],excluded:['meal_voucher'],note:'國內餐飲不含餐券；小額支付依樂饗購指定消費資格認定。'},
 {id:'ride',merchants:['Uber','Grab','yoxi','台灣大車隊'],excluded:['long_rental','airport_transfer','designated_driver','corporate_rental','subscription_rental','street_cash'],note:'叫車限 App 或車上刷卡的短程服務，不含接送、長租、代駕等。'},
 {id:'airline',merchants:['中華航空','長榮航空','星宇航空','台灣虎航','國泰航空','樂桃航空','阿聯酋航空','酷航','捷星航空','日本航空','ANA全日空','亞洲航空','聯合航空','新加坡航空','越捷航空','大韓航空','達美航空','土耳其航空','卡達航空','法國航空'],excluded:['indirect_booking','airline_non_ticket','mileage_fee','package'],note:'航空限指定公司臨櫃、官網或 App 機票；非機票、哩程兌換附加費及套裝不適用。'},
 {id:'hotel',merchants:['國泰飯店觀光事業','台灣萬豪國際集團酒店','晶華國際酒店集團','台灣洲際酒店集團','寒舍集團','雲朗觀光','煙波國際觀光集團','台灣長榮酒店','老爺酒店集團','虹夕諾雅 谷關','星野集團','全球迪士尼飯店','東橫INN'],excluded:['indirect_booking','package','hotel_non_room'],note:'指定住宿限飯店臨櫃或官網直接訂房；交通、樂園或機酒套票不適用住宿加碼。'},
 {id:'booking',merchants:['Klook','KKday','Agoda','Trip.com','ezTravel易遊網','易遊網'],excluded:['preauthorization'],note:'先訂後付須以實際扣款與授權日確認方案；預授權不當作已發生消費。'},
 {id:'agency',merchants:['雄獅旅遊','雄獅旅行社','可樂旅遊','東南旅遊','五福旅遊','山富旅遊','鳳凰旅行社','Ezfly易飛網','永利旅行社','三賀旅行社'],excluded:['franchise','agency_non_travel'],note:'指定旅行社限直營旅遊商品，不含加盟或子公司。'},
 {id:'charging',merchants:['U-POWER','EVOASIS','EVALUE','iCharging'],excluded:[],note:'指定充電站含該商戶經綠界或藍新交易；須確認實際特店。'},
 {id:'carpark',merchants:['車麻吉'],excluded:['fuel','charging'],note:'車麻吉限停車，不含加油、充電。'},
 {id:'utaggo',merchants:['uTagGo'],excluded:['monthly_parking'],note:'uTagGo：限合格停車消費，不含月租停車。'},
 {id:'formosa_fuel',merchants:['台塑石油加油站','台亞加油站','福懋加油站','統一速邁樂','統一速邁樂(限本島)加油站'],excluded:['stored_value','wallet_topup','third_party_qr','wrong_branch'],note:'台塑家加油站排除儲值與第三方掃碼；統一速邁樂限本島。'},
 {id:'formosa_store',merchants:['台塑生醫','台塑生醫實體門市','長庚生技','長庚生技實體門市','台塑蔬菜','台塑蔬菜實體門市'],channel:'offline',excluded:['third_party_gateway','wrong_branch'],note:'指定健康生活實體門市；不含綠界、藍新、91APP等第三方金流。'},
 {id:'formosa_web',merchants:['台塑購物網'],excluded:['third_party_gateway'],note:'台塑購物網不含綠界、藍新、91APP等第三方金流。'},
 {id:'allpay',merchants:['全聯福利中心','全聯','大全聯','全支付國內合作通路'],excluded:['tax','bill','cross_border','stored_value','wallet_topup','donation','ride_code','tobacco_alcohol','agency_sale','infant_formula','paper_voucher','electronic_ticket','welfare_card','excluded_item'],note:'全支付方案：購買合格商品或服務；排除繳稅繳費、跨境、儲值、捐款、乘車碼、菸酒、代收代售、指定奶粉、禮券、福利卡及公告排除商品。'}
];
const CUBE_EXCLUDED_TYPES=['gift','agency_sale','paper_voucher'];
function cubeTransactionConditions(merchant){
  return CUBE_TRANSACTION_CONDITIONS.filter(c=>c.merchants.some(m=>normMerchant(m)===normMerchant(merchant)));
}
function cubeTransactionEligibility(ctx,card){
  const conditions=cubeTransactionConditions(ctx.merchant);
  const kind=ctx.cubeTransactionType||'unknown';
  const denied=conditions.filter(c=>(c.country&&ctx.country!==c.country)||(c.channel&&ctx.channel!==c.channel)||c.excluded.includes(kind)||(c.id==='allpay'&&(ctx.cubeCrossBorder||ctx.currency!=='TWD')));
  const nonReward=['tax','bill','preauthorization','street_cash'].includes(kind);
  // A known exclusion from a named benefit is conservatively not reclassified as another specified benefit.
  // The merchant's ordinary reward eligibility remains separately evaluated.
  const unknownGateway=['third_party_gateway','third_party_qr'].includes(kind);
  const approvedCharging=kind==='approved_charging_gateway' && conditions.some(c=>c.id==='charging');
  const ineligibleGateway=unknownGateway||(kind==='approved_charging_gateway'&&!approvedCharging);
  return {conditions,denied,specified:!nonReward&&!denied.length&&!CUBE_EXCLUDED_TYPES.includes(kind)&&!ineligibleGateway,general:!nonReward};
}
