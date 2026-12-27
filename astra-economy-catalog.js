/* ASTRA:INK 經濟權威目錄盤點（2026-12-22 A 線 K5 §12 落地，本機，未部署）
   §12 落地：12-economy-authority.sql 補 52 列資格/全域保底/碎片滿級/
   gift 分級單倍每日10/年度未來窗口/未目錄化 economy_operation 路由/
   遷移封鎖擴充；目錄 seed 全停用、旗標關閉，啟用走集中時段。
   目的：把全部經濟/好感操作逐項登記為「已目錄化（有後端 RPC/目錄）」
   或「未目錄化（authority 模式被閘門 fail-closed 擋下）」，作為旗標
   authority_config.enabled 開啟前的前置清單。數值全部轉錄現行前端
   （astra-main-bundle.js __astraActions / index.html / B-lite RULES），
   本檔不改任何數值、不開旗標、不部署。
   class 分類（後端施工型態）：
   - static：固定金額一次性，reward_catalog 可承載（仍需資格 predicate）
   - periodic：每日/每週/每月/活動/年度重複，目錄需期間鍵＋伺服器日期
   - computed：金額由分數/折扣/玩家輸入決定，須伺服器重算函式
   - affinity：好感增減，affinity_action_catalog 承載（需分級/上限）
   - spend：扣款（可變金額），須伺服器餘額檢查＋對方入帳原子性
   - local：純本機偏好/狀態，不進權威（展示卡、筆記等）
   eligibility：後端目前能驗證的資格；'none' = claim_reward 只查
   requires_chapter，啟用前須補 predicate，否則知道 claimId 即可領。 */
(function (global) {
'use strict';

/* ---- 已目錄化（後端存在，seed 全停用，旗標關閉） ---- */
var ROUTED = [
  { action: 'drawCards', rpc: 'draw_gacha', class: 'computed',
    cost: { single: 100, ten: 1000, currency: 'xingmo' },
    ratesBp: { SSR: 300, SR: 1700, gufengSR: 9700 },
    pitySsr: 50, tenPullSrGuarantee: true,
    diffs: ['pity-scope', 'gufeng-fallback', 'duplicate-unlock-shards',
      'result-fields'] },
  { action: 'exchangeCard', rpc: 'exchange_shards_for_card',
    class: 'computed',
    frontendCost: { R: 50, SR: 150, SSR: 400 },
    backendCost: null, /* fragment_exchange_catalog 三列 null/停用 */
    diffs: ['shard-rate-unapproved'] },
  { action: 'grantStarInk:catalog', rpc: 'claim_reward', class: 'static',
    seedRows: 66, /* 09 seed：主線13+支線19+complete1+archive15+年度18 */
    groups: [
      { prefix: 'storynew-ch', amount: 100, eligibility: 'chapter' },
      { prefix: 'storynew-side-', amount: 50, eligibility: 'none' },
      { prefix: 'storynew-first-orbit-complete-v1', amount: 300,
        eligibility: 'chapter' },
      { prefix: 'fo-archive-', amount: [100, 300], eligibility: 'none' },
      { prefix: 'annual:', amount: [500, 1000], eligibility: 'none',
        years: [2026, 2027], diffs: ['annual-window', 'annual-old-claims'] }
    ] },
  { action: 'choiceAffinity', rpc: 'apply_affinity', class: 'affinity',
    via: 'authority-gate queue (story-new)',
    deltas: { choice_best: 8, choice_great: 5, choice_good: 2,
      choice_neutral: 0, choice_bad: -2, reject: 0 } },
  { action: 'spendStarInk', rpc: 'economy_operation:spend_mailbox',
    class: 'spend' },
  { action: 'buyShopItem', rpc: 'economy_operation:shop_buy',
    class: 'computed' },
  { action: 'buyGift', rpc: 'economy_operation:gift_buy',
    class: 'computed',
    tiers: { fav: { affinity: 6, mood: 3 }, like: { affinity: 3, mood: 2 },
      neutral: { affinity: 1, mood: 1 }, dislike: { affinity: 0, mood: -2 },
      boundary: { affinity: -2, mood: -2 } },
    capPerMemberPerDay: 10, moodDouble: false /* §12 心情無法可靠驗證單倍 */ },
  { action: 'claimDailyLogin', rpc: 'economy_operation:daily_login',
    class: 'periodic' },
  { action: 'claimMission', rpc: 'economy_operation:mission_claim',
    class: 'periodic', missionCount: 55 },
  { action: 'claimAllMissions', rpc: 'economy_operation:mission_claim_all',
    class: 'periodic' },
  { action: 'claimCollectionBond', rpc: 'economy_operation:bond_claim',
    class: 'static' },
  { action: 'claimCardStory', rpc: 'economy_operation:card_story_claim',
    class: 'static' },
  { action: 'completeMiniGame', rpc: 'economy_operation:minigame_complete',
    class: 'computed' },
  { action: 'completeQuest', rpc: 'economy_operation:quest_complete',
    class: 'computed', questCount: 13 },
  { action: 'applyInteraction', rpc: 'economy_operation:interaction',
    class: 'affinity' },
  { action: 'setFeaturedCard', class: 'local', mirrorChecked: true },
  { action: 'setEquippedCard', class: 'local', mirrorChecked: true }
];

/* ---- 刻意不路由：閘門 BLOCKED（authority/paused/unknown 擋下） ---- */
var BLOCKED = [
  { action: 'saveStoryProgress', class: 'static',
    detail: '舊主線獎勵不目錄化（§12）：存檔相容、權益在遷移餘額、防重領封鎖' },
  { action: 'resetGame', class: 'local',
    detail: '重置走集中批准，authority 模式擋下為刻意設計' }
];

/* 已路由 operation 數值登記（轉錄現行前端，12 SQL 伺服器重算） */
var OPERATION_DETAIL = [
  { action: 'spendStarInk', class: 'spend',
    detail: '郵箱寄信附星墨，金額玩家自選（>0、餘額檢查）',
    backendNeed: 'spend RPC＋收件入帳/回信獎勵原子性；上限與每日次數沿用郵箱規則' },
  { action: 'buyShopItem', class: 'computed',
    items: { ap1: { coin: 120, ink: 300, dayCap: 3 },
      energy: { coin: 80, ink: 250, dayCap: 5 },
      gift: { coin: 90, ink: 250, dayCap: 3 },
      shards: { coin: 100, ink: 300, dayCap: 5 },
      banner: { coin: 300, ink: 800, own: true },
      lightstick: { coin: 450, ink: 1200, own: true },
      lightboard: { coin: 600, ink: 1600, own: true } },
    effects: 'ap+1(上限9)/四人體力+30/四人心情+5好感+1/碎片+10(上限999)/收藏品',
    discount: '日期+商城(general/weekend/event)+幣別 hash 選品，特價 10-45%',
    backendNeed: '商品目錄＋折扣 hash 伺服器重算（同演算法）＋日上限（台北日、遊戲日口徑待定）＋效果分流（AP/體力/心情屬本機狀態，好感/碎片屬權威）' },
  { action: 'buyGift', class: 'computed',
    itemCount: 16, currency: 'starcoin', priceRange: [30, 140],
    discount: '同商城 hash 折扣',
    tiers: { fav: { affinity: 6, mood: 3, doubleAtMood: 99 },
      like: { affinity: 3, mood: 2 }, neutral: { affinity: 1, mood: 1 },
      dislike: { affinity: 0, mood: -2 },
      boundary: { affinity: -2, mood: -2 } },
    capPerMemberPerDay: 10,
    backendNeed: 'gift 分級 action（gift_fav/like/neutral/dislike）＋喜好表伺服器化＋扣星幣原子性；心情>=99 雙倍屬客戶端狀態，伺服器無法驗證（見 diffs）',
    diffs: ['gift-tier-seed', 'gift-mood-double'] },
  { action: 'claimDailyLogin', class: 'periodic',
    formula: '100 + min(streak-1,5)*20（上限 200/日）',
    backendNeed: '伺服器 streak 狀態（台北日期、連續判定），claim 鍵 daily-login:YYYY-MM-DD' },
  { action: 'claimMission', class: 'periodic',
    missionCount: 55,
    categories: { daily: 7, weekly: 7, monthly: 6, event: 5,
      achievement: 20, private: 10 },
    backendNeed: '任務目錄（金額轉錄 bundle pu 表）＋進度事件伺服器化或簽章上報；claim 鍵含期間（daily:日期/weekly:週一/monthly:年月/event:實例/achievement）' },
  { action: 'claimAllMissions', class: 'periodic',
    backendNeed: '同 claimMission，批次逐項冪等、部分成功可回報' },
  { action: 'claimCollectionBond', class: 'static',
    milestones: { 5: { ink: 50, aff: 2 }, 10: { ink: 100, aff: 3 },
      20: { ink: 200, aff: 5 }, 31: { ink: 400, aff: 8 },
      40: { ink: 600, aff: 10 }, 50: { ink: 1000, aff: 15 },
      60: { ink: 1500, aff: 20 } },
    also: '四人各 +aff、心情 +3',
    backendNeed: 'reward_catalog 7 列＋資格 predicate（權威卡種數>=里程碑）＋好感分流；舊 bondClaims 遷移封鎖' },
  { action: 'claimCardStory', class: 'static',
    byRarity: { R: { ink: 20, aff: 2 }, SR: { ink: 40, aff: 3 },
      SSR: { ink: 80, aff: 5 } },
    groupCardAff: 2, /* 團卡四人各 +2 */
    backendNeed: '逐卡 claim（164 卡）或稀有度函式＋資格 predicate（權威持有該卡）；舊 storyClaims 遷移封鎖' },
  { action: 'completeMiniGame', class: 'computed',
    ink: '20（cardlink 30）+ 帶卡加成 R5/SR10/SSR20',
    coins: 'round(min(score,1000)/25) + 速度獎勵上限 30',
    affinity: '分數級距 1/2/2/3，帶 wide 卡 +2、帶他人卡 +1',
    cap: '全小遊戲合計每日 9 次有獎（遊戲日）',
    backendNeed: '分數伺服器不可驗證（客戶端回報）→ 需每日總量上限＋單次上限封頂，或接受信任但封頂；星幣/星墨/好感三路原子性' },
  { action: 'completeQuest', class: 'computed',
    questCount: 13,
    ink: { storySuccess: 80, freeSuccess: 60, storyAlt: 40, freeAlt: 30 },
    affinity: { storySuccess: 8, freeSuccess: 5, storyAlt: 3, freeAlt: 2 },
    backendNeed: '任務目錄＋分數門檻伺服器重算（分數仍客戶端回報）＋劇情任務一次性 claim、自由任務每日' },
  { action: 'applyInteraction', class: 'affinity',
    kinds: '聊天/摸摸頭/AP 互動/送禮/郵箱來信/咖啡館等，delta 由呼叫端給',
    blite: { chat: '前10全額、11-30減半封頂+1、30後0、重複內容0',
      pat: '+2/次、每日上限6', ap: '每人每日前15全額、超出減半',
      gift: '每人每日10次（與 buyGift 合計）' },
    backendNeed: 'kind→action 目錄化（chat/pat/ap/gift/mail/cafe 分級）＋每日計數伺服器化（台北日）；心情/體力/經驗/AP 扣點屬本機狀態，好感屬權威，須拆分結算' },
  { action: 'saveStoryProgress', class: 'static',
    detail: '舊主線：每解鎖一章 +100（story-chapter-N）、完成 +300（story-completed）',
    backendNeed: '舊版封存路徑；建議不目錄化、authority 模式維持擋下（新主線獎勵已目錄化），舊玩家未領者由遷移餘額涵蓋' },
  { action: 'resetGame', class: 'local',
    detail: '重置存檔；authority 模式擋下為刻意設計',
    backendNeed: '不路由；重置走 O10 集中批准（備份+範圍確認），權威資料另行處理' }
];

/* ---- grantStarInk 前綴（§12 後走 grant_claim 伺服器表定金額；
   qa2-auto/未知後端擋下不鑄幣） ---- */
var GRANT_UNCATALOGED = [
  { prefix: 'fam-', class: 'static', amount: '里程碑 10/30/60/100 → 50/100/200/300（每位工作人員）',
    eligibility: 'none', note: '熟悉度屬本機 store，伺服器無此狀態' },
  { prefix: 'redpacket-', class: 'computed', amount: '粉絲群紅包（訊息決定）',
    eligibility: 'none', note: '金額/發放由客戶端訊息產生，須伺服器發放或封頂' },
  { prefix: 'staff-date-', class: 'periodic', amount: 30,
    eligibility: 'none', note: '每日一次（claim 含日期）' },
  { prefix: 'mailbox-reply-ink-', class: 'computed',
    amount: '回信附星墨（寄信時決定）', eligibility: 'none',
    note: '與 spendStarInk 連動，須同一原子流程' },
  { prefix: 'mailbox-gift-', class: 'static',
    amount: '見面禮 1000 / 綁定信箱 3000', eligibility: 'none',
    note: '綁定資格伺服器可驗（auth email）；見面禮一次性' },
  { prefix: 'onboard-', class: 'static',
    amount: '新人任務 6 項 120-250', eligibility: 'none',
    note: '完成條件多為 visited 本機旗標，伺服器不可驗' },
  { prefix: 'combo-', class: 'static', amount: 50, eligibility: 'none',
    note: '跨團關係階段，本機 store' },
  { prefix: 'atlas-stardust-', class: 'static', amount: '星塵里程碑（表定）',
    eligibility: 'none' },
  { prefix: 'atlas-event-', class: 'computed',
    amount: '天象事件（claim 含 timestamp，可重複）', eligibility: 'none',
    note: 'timestamp claim 無冪等上限，權威化須改每日/每事件鍵＋上限' },
  { prefix: 'atlas-ach-', class: 'static', amount: '成就表定',
    eligibility: 'none', note: '本機先標 achClaimed 再 grant，擋下會遺失（見 preMarked）' },
  { prefix: 'cafe-sell-', class: 'computed',
    amount: '品質*8，每日上限 3 次（bigpush 守衛改寫 claim 鍵）',
    eligibility: 'none' },
  { prefix: 'cafe-order-', class: 'periodic', amount: 60,
    eligibility: 'none', note: '每日一次' },
  { prefix: 'casebook-', class: 'static', amount: 80, eligibility: 'none' },
  { prefix: 'network-', class: 'static', amount: 50, eligibility: 'none',
    note: '本機先標 unlockScenes 再 grant，擋下會遺失' },
  { prefix: 'qa2-auto-', class: 'computed',
    amount: '無 claimId 的 grant 由守衛補隨機鍵（上限 3000）',
    eligibility: 'none', note: '任何未帶 claimId 的發放都落此類，權威化前須逐呼叫端補鍵' }
];

/* 進度上報（非直接發獎、閘門未擋）：任務進度事件寫本機
   missionEvents，claimMission 依此判定。權威化時此入口即
   進度偽造面，須伺服器事件表＋來源驗證或封頂。 */
var PROGRESS = [
  { action: 'recordMissionActivity', class: 'periodic',
    backendNeed: 'missionEvents 伺服器化（activity/日期/週鍵由伺服器蓋章）' }
];

/* 本機先標記已領、再呼叫 grant 的呼叫端：authority 擋下時
   本機標記已消費、伺服器未入帳 → 獎勵遺失且無法重領。
   旗標開啟前須改為「grant 成功才標記」或待領佇列（同 story-new）。 */
var PRE_MARKED_CLAIMS = ['atlas-ach-', 'network-', 'onboard-',
  'mailbox-gift-', 'mailbox-reply-ink-', 'fam-', 'redpacket-'];
/* §12 修復：成功/pending/already 才標記，失敗取消標記可重試；
   unknown 模式 grant 先進待領佇列，模式確定後擇一結算 */

/* ---- 前後端數值/規則差異（不擅改，附推薦見報告） ---- */
var DIFFS = [
  { id: 'pity-scope', topic: 'SSR 保底計數範圍',
    frontend: '全域 pitySsr（跨池累計，50 抽保底）',
    backend: '每池 player_gacha_state.since_ssr',
    impact: '換池玩家保底進度不互通；限定池期間抽不滿 50 抽等於無保底' },
  { id: 'gufeng-fallback', topic: '古風池無 R 卡機率',
    frontend: '全池 SSR3%/SR17%/R80% 擲骰，R 落點由 f1 往上找卡（實質 SR）',
    backend: 'gufeng SR 9700bp（SSR300+SR9700）',
    impact: '結果分佈近似一致（SSR3/SR97），但前端十連 SR 保底與 pity 判定順序不同，邊界機率微差' },
  { id: 'duplicate-unlock-shards', topic: '重複卡轉碎片時機',
    frontend: '先升解鎖度（上限5），滿級後重複才轉碎片 R10/SR30/SSR100',
    backend: 'player_cards 只有 copies；convert_duplicate_to_shards 任意重複可轉（保留1張）',
    impact: '權威模式若直接啟用轉換，玩家可跳過養卡直接換碎片，經濟節奏改變；解鎖度未進權威表' },
  { id: 'shard-rate-unapproved', topic: '碎片匯率',
    frontend: '兌換成本 R50/SR150/SSR400；重複產出 R10/SR30/SSR100',
    backend: 'fragment_exchange_catalog 三列 null/停用（未批准）',
    impact: 'authority 模式兌換停用（文案已玩家化）；批准時須同時定產出與成本，維持現行比例即不改經濟' },
  { id: 'gift-tier-seed', topic: '送禮好感分級',
    frontend: 'B-lite fav6/like3/neutral1/dislike0/boundary-2，每人每日10次',
    backend: '單一 gift action delta0 停用、cap10',
    impact: '須新增 gift_fav 等分級 action seed（值引用 B-lite，不另定）' },
  { id: 'gift-mood-double', topic: 'fav 心情>=99 好感雙倍（12）',
    frontend: '心情為本機狀態，buyGift/applyInteraction 皆適用',
    backend: '伺服器無心情狀態，無法驗證',
    impact: '權威化選項：取消雙倍（改經濟，需批准）／伺服器心情狀態化（大工程）／接受客戶端宣稱但每日封頂' },
  { id: 'annual-window', topic: '年度獎勵領取窗口',
    frontend: '活動期間/補參與窗/復刻輪才可領（annual-events 判定）',
    backend: 'claim_reward 無日期窗口檢查，seed 2026+2027 兩年皆停用',
    impact: '若直接啟用 seed，知道 claimId 可提前領兩年獎勵；須加窗口 predicate 或只啟用當期' },
  { id: 'annual-old-claims', topic: '年度舊 claims 遷移',
    frontend: '年度 claims 存 annual store（鍵 christmas:2026:bonus），不在 gacha.claims',
    backend: 'migrate_legacy 只匯入 gacha.claims 中對應目錄者',
    impact: '已領 2026 年度者遷移後可重領；只開未來年度可避開（既有 B3 推薦）' },
  { id: 'result-fields', topic: '抽卡結果欄位',
    frontend: 'isNew/shardsGained/unlockLevel/unlockUp/pityTriggered',
    backend: '只回 card_id/rarity，閘門補 false/0',
    impact: 'authority 模式抽卡演出少新卡/升解鎖/保底提示，須後端補欄位或前端以鏡像差分推導' },
  { id: 'claim-eligibility', topic: '目錄獎勵資格驗證',
    frontend: '讀完支線/完成條件才呼叫 grant',
    backend: 'claim_reward 只驗 requires_chapter（主線13+complete 有，其餘 52 列無）',
    impact: '支線/archive/年度獎勵知道 claimId 即可領；啟用前須補 predicate（支線完成事件/窗口）' },
  { id: 'migrate-claims-scope', topic: '遷移封鎖範圍',
    frontend: 'claims 分散：gacha.claims/bondClaims/storyClaims/missionClaims/annual store/各 store 標記',
    backend: 'migrate_legacy 只匯入 gacha.claims 對應目錄者，其餘記 unmapped',
    impact: '未匯入的一次性獎勵遷移後可重領；目錄化每批須同步擴遷移封鎖來源' }
];

/* 旗標開啟前置（全部完成前 authority_config.enabled 不可開） */
var FLAG_BLOCKERS = [
  '12 SQL 部署＋authority_activate_economy 啟用（集中時段，未部署）',
  '線上完整流程＋iOS 真機驗收（本機 PGlite/headless 不算）',
  '真並發驗證（PGlite 單連線，advisory lock 待線上雙連線實測）',
  '小遊戲/任務分數與部分任務進度仍客戶端回報（後端公式/上限封頂）',
  'AP/體力/心情/經驗等本機狀態效果未權威化（好感/貨幣已拆分結算）',
  '私人任務 producer allowlist 集中設定（未設定前私人任務不可領）',
  'qa2-auto 無 claimId 發放呼叫端補正式 claimId（後端已擋下）',
  '遊戲日 vs 台北日重置口徑差異確認（後端台北日，見報告推薦）'
];

function classifyClaim(claimId) {
  if (!claimId || typeof claimId !== 'string') return 'uncataloged';
  if (/^(storynew|fo-archive)-[a-z0-9-]+-v1$/.test(claimId))
    return 'catalog';
  if (/^annual:[a-z-]+:\d{4}:bonus$/.test(claimId)) return 'catalog';
  for (var i = 0; i < GRANT_UNCATALOGED.length; i++)
    if (claimId.indexOf(GRANT_UNCATALOGED[i].prefix) === 0)
      return 'uncataloged:' + GRANT_UNCATALOGED[i].prefix;
  return 'uncataloged:unknown';
}
function coverage() {
  var byClass = {};
  BLOCKED.concat(GRANT_UNCATALOGED).forEach(function (x) {
    byClass[x.class] = (byClass[x.class] || 0) + 1;
  });
  return { routed: ROUTED.length, blockedActions: BLOCKED.length,
    operationDetail: OPERATION_DETAIL.length,
    grantPrefixes: GRANT_UNCATALOGED.length, diffs: DIFFS.length,
    uncatalogedByClass: byClass, flagReady: false,
    flagBlockers: FLAG_BLOCKERS.slice() };
}

var api = { ROUTED: ROUTED, BLOCKED: BLOCKED,
  OPERATION_DETAIL: OPERATION_DETAIL, PROGRESS: PROGRESS,
  GRANT_UNCATALOGED: GRANT_UNCATALOGED, PRE_MARKED_CLAIMS: PRE_MARKED_CLAIMS,
  DIFFS: DIFFS, FLAG_BLOCKERS: FLAG_BLOCKERS,
  classifyClaim: classifyClaim, coverage: coverage };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraEconomyCatalog = api;
})(typeof window !== 'undefined' ? window : globalThis);
