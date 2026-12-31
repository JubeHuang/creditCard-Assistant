# 2027 Q1 Richart 變更（2026-12-31 查核，部分）
- 官方七大刷／Chill 2.0：https://web.taishinbank.com.tw/TSB/personal/credit/intro/overview/future/ab46dfa7-5d88-11f1-b50f-0050568c09e3 。活動 2027-01-01 至 2027-03-31；Level 2、台新自扣；10%、5%、3.3% 三層，依本期官網各分類特店清單更新。Pinkoi、KX PILATES 仍為 5%；新增壽司郎、藏壽司等 10%，及寵物、HAY 等 5%；PUMA、HOKA、Salomon 等不在新版清單，不延用舊加碼。四月起不假定延續。保留 2026 規則。
- 三、消費回饋 1(3)、(4)：Chill 限臺灣獨立店或線上官網，指定平台除外；實體卡（含直接輸入）、Apple Pay、台新Pay、LINE Pay 等符合條件。透過其他百貨、外送或網購平台不視為原品牌直刷。引擎沿用單筆購買、顯示的支付方式；商家辨識、分店及平台的完整條件仍待逐項覆核。
- 官方領券：https://www.taishinbank.com.tw/TSB/personal/credit/intro/overview/future/77509a62-84c5-11f0-b432-0050568c09e3 。2027 Q1 指定台幣臺灣 LINE Pay +0.7%，每月 300 點；Pay著刷 2.3% +0.7%=3%，非 3.8%。須領當月券、台新帳戶扣繳及官方 LINE 個人化綁定。1/5、1/29、2/26 10:00 各月開放，限量 250,000 張；交易月份次月 15 日前須入帳。每筆加碼取整。新增選擇是否已符合領券條件，預設未領；如已領按完整額度估算，維持不記錄當月已用額度的單筆比較範圍。
- 影像：2026-12-31 目視主頁 Chill 10 個分類圖（COCKTAIL.png、tapioca.png、dining.png、fandom2.png、movie.png、pet.png、camera.png、vitamin.png、EXERCISE.png、shopping.png），皆為無文字的裝飾分類圖；另檢視主頁喇叭圖（3-1_B_20190808.png）及領券頁 4 個社群圖示，無額外權益文字。全頁 SVG、背景、其他活動圖卡尚未完整清查。
- 測試：條款推導的日期邊界、Pinkoi/KX、商家變動、LINE Pay 未領/已領、幣別、超商及全盈排除、每月上限、逐筆取整、同一單筆 Chill 搭配券、實際 calculate UI。維持 userProfile.js 不變，不修改其他卡。
- 2026-12-31 本機全套測試：36 通過，2 失敗（原 main 已有的支付選項與 CUBE My FamiPay 回歸）；Richart 新增測試全部通過。獨立覆核及完整資料查核仍未完成，本分支不可合併或部署。

- 後續同日修復 main 原有兩項失敗：UI 與自動推薦不顯示 My FamiPay／台塑Pay，PX Pay 只在全聯等指定商家出現；內部直接計算仍保留已核實的 CUBE 規則及正反例，避免 UI 移除改變銀行權益。最新本機全套 39/39 通過。完整資料查核仍為 partial。
