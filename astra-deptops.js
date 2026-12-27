/* ASTRA:INK 部門協作（施工線A 2026-12-21，測試服本機，未部署、未標驗收）
   八部門協作任務完整閉環：本週任務輪替 → 接下排程 → 選做法 →
   完成回報（部門信任／跨部門默契／成員日常記憶）→ 存檔 → 回顧紀事。
   守則：獨立存檔 astra-deptops-v1（依玩家隔離）；不寫主存檔、不動
   星墨／好感（B-lite 定案）／公司預算／主線／戀愛狀態；戀愛只唯讀
   core 世界線決定私下反應台詞，永不自動公開、不改 visibility。
   佛心：每週容量只是節奏上限，沒做完不扣分、不封鎖、隔週自然輪替；
   延後／放下任務零懲罰。數值為可配置候選，非最終平衡。
   整合方式（整合快照統一處理，本檔不改 index.html）：在其他 astra-*.js
   之後加一行 <script src="astra-deptops.js?v=..."></script> 即可，
   入口自動注入 #ab3-tabs「部門協作」。 */
(function (global) {
'use strict';

var KEY = 'astra-deptops-v1';
var MAIN_SAVE_KEY = 'astra-ink-share-save-v1';
var CORE_KEY = 'astra-core-v2';
var CONFIG = {
  candidate: true,
  weeklyCapacity: 3, /* 每週可完成的部門任務數（節奏上限，非懲罰） */
  trustLevels: [0, 3, 7, 12, 20],
  trustNames: ['初次合作', '熟悉流程', '彼此信任', '默契搭檔', '核心夥伴'],
  approachFx: {
    lead:     { trust: 2, partnerTrust: 0, synergy: 0, autonomy: 0, skill: 1 },
    delegate: { trust: 1, partnerTrust: 0, synergy: 0, autonomy: 1, skill: 0 },
    collab:   { trust: 1, partnerTrust: 1, synergy: 1, autonomy: 0, skill: 0 }
  },
  milestones: [
    { id: 'done5',  kind: 'completed', at: 5,  text: '部門協作紀事：完成 5 件部門任務，各部門開始認得妳的工作方式了。' },
    { id: 'done15', kind: 'completed', at: 15, text: '部門協作紀事：完成 15 件部門任務，林知夏說妳已經能自己抓節奏了。' },
    { id: 'done30', kind: 'completed', at: 30, text: '部門協作紀事：完成 30 件部門任務，妳是各部門都想先問一聲的人。' },
    { id: 'syn5',   kind: 'synergy',   at: 5,  text: '部門協作紀事：跨部門協作 5 次，部門之間開始會主動互通消息。' },
    { id: 'syn12',  kind: 'synergy',   at: 12, text: '部門協作紀事：跨部門協作 12 次，星蝕方舟的內部流程因為妳順了很多。' }
  ]
};
var MEMBERS = {
  lujin: '陸燼', baiyuche: '白予澈', xiayaoan: '夏曜安', shenluheng: '沈律衡'
};
/* 交往後私下反應（唯讀 core 判定；只出現在玩家自己的回顧裡，
   不公開、不影響其他團員、不改任何戀愛狀態） */
var LOVER_LINE = {
  lujin: '陸燼等人都走了才靠過來，壓低聲音：「經紀人忙成這樣，晚上陪我吃飯，算加班補償。」',
  baiyuche: '白予澈把妳桌上涼掉的茶換成熱的，什麼都沒說，只留了一句：「先休息，剩下的我陪妳看。」',
  xiayaoan: '夏曜安偷偷塞給妳一顆糖，眨眨眼：「這是只給妳的，別人沒有喔。」',
  shenluheng: '沈律衡把妳的行程表默默排開了一段空白，淡淡地說：「這段時間，留給妳自己。……也留給我。」'
};
/* 八部門（負責人沿用 core NPC 名單 DRAFT；林知夏為玩家直屬主管） */
var DEPTS = [
  { id: 'agency', name: '藝人經紀', lead: '林知夏', focus: '行程、邀約與成員狀態的總窗口', tasks: [
    { id: 'agency-schedule', title: '核對下週四人行程衝突', partner: 'stage',
      desc: '把四人下週的錄音、排練、採訪排在一起看，撞期的先標出來，休息時間也要留夠。',
      result: '行程表重新排順了，撞期的兩段移開，週日整天留給休假。林知夏點點頭：「這樣排，四個人才撐得住。」' },
    { id: 'agency-media', title: '整理媒體採訪需求清單', partner: 'marketing', member: 'shenluheng',
      desc: '這週收到好幾家媒體的採訪邀請，先把主題、時間、題目方向整理成一張清單，再決定接哪些。',
      result: '清單整理好了，接的、不接的都標了理由。沈律衡看完只說：「題目先給我，其餘妳決定就好。」' },
    { id: 'agency-health', title: '安排成員健康檢查時段', partner: 'training', member: 'xiayaoan',
      desc: '年度健康檢查要排進空檔，不能跟演出和錄音撞在一起，也要避開成員最累的那幾天。',
      result: '四人的檢查時段都排好了。夏曜安湊過來問：「檢查完可以吃冰淇淋嗎？我請客！」' }
  ]},
  { id: 'music', name: '音樂製作', lead: '程曼音', focus: '錄音、編曲與作品品質', tasks: [
    { id: 'music-studio', title: '錄音室時段協調', partner: 'agency', member: 'lujin',
      desc: '下週錄音室有三組人要用，把四人的錄音時段先卡好，留一段緩衝給重錄。',
      result: '時段卡好了，還多留了兩小時緩衝。陸燼伸了個懶腰：「有緩衝好啊，唱不好還能再來一次。」' },
    { id: 'music-demo', title: '新歌 demo 內部試聽整理', partner: 'marketing', member: 'baiyuche',
      desc: '把最近收到的 demo 依風格分類，標出適合四人聲線的幾首，排進內部試聽會。',
      result: '試聽清單排好了。白予澈聽完其中一首，停了幾秒：「這一首，留下來細談。」' },
    { id: 'music-mix', title: '樂手與混音排程確認', partner: 'finance',
      desc: '確認樂手檔期和混音師的交件時間，費用明細先對一遍，避免最後一刻才發現超支。',
      result: '檔期和交件時間都對上了，明細也核完。程曼音說：「節奏抓得不錯，作品會謝謝妳的。」' }
  ]},
  { id: 'marketing', name: '行銷企劃', lead: '方以諾', focus: '宣傳節奏、社群與粉絲連結', tasks: [
    { id: 'mkt-social', title: '社群貼文排程審核', partner: 'agency', member: 'xiayaoan',
      desc: '把下週的官方貼文排程看一遍，成員個人貼文和團體宣傳不要擠在同一天。',
      result: '排程調整好了，每天都有呼吸的空間。夏曜安已經先想好自己那篇要放哪張照片了。' },
    { id: 'mkt-fan', title: '粉絲應援活動企劃對接', partner: 'stage',
      desc: 'ORBIT 的應援企劃送來了，確認場地規則和時間，讓粉絲的心意能好好送到舞台上。',
      result: '對接完成了，應援的時間點和舞台流程接得剛剛好。方以諾說：「粉絲會很開心的。」' },
    { id: 'mkt-teaser', title: '預告影片發布節奏確認', partner: 'music',
      desc: '預告影片有三支，發布間隔要拉開，每一支都要留時間讓討論發酵，不要自己打自己。',
      result: '三支預告的節奏定好了，一支比一支更接近正式公開，期待感慢慢堆起來。' }
  ]},
  { id: 'stage', name: '演出製作', lead: '陳柏哲（阿哲）', focus: '舞台、燈光音響與現場流程', tasks: [
    { id: 'stage-blocking', title: '舞台動線與換場演練安排', partner: 'training', member: 'lujin',
      desc: '下一場演出的換場只有九十秒，動線要先排演一次，誰先下、誰後上都要定好。',
      result: '動線演練排好了。陸燼走了一遍，笑著說：「九十秒，夠我耍帥了。」' },
    { id: 'stage-tech', title: '燈光音響需求單核對', partner: 'finance',
      desc: '把燈光和音響的需求單逐項核對，備用設備也要列進去，現場不能靠運氣。',
      result: '需求單核完了，備用麥克風和耳返都加進去了。阿哲拍拍單子：「這樣我睡得著了。」' },
    { id: 'stage-backstage', title: '後台休息區動線規劃', partner: 'agency', member: 'shenluheng',
      desc: '後台休息區要讓四人能真正休息，採訪和妝髮的動線不要穿過休息區。',
      result: '休息區隔出來了，安靜又不被打擾。沈律衡看了一眼：「……這樣很好。」' }
  ]},
  { id: 'training', name: '藝人培訓', lead: '高翔', focus: '舞蹈、課程與體能節奏', tasks: [
    { id: 'train-dance', title: '舞蹈排練進度追蹤', partner: 'stage', member: 'xiayaoan',
      desc: '新編舞練到哪一段了、誰的動作還不順，先跟高翔對一遍，再決定要不要加練。',
      result: '進度對完了，不用加練，節奏剛剛好。夏曜安比了個勝利手勢：「我就說我們可以！」' },
    { id: 'train-class', title: '個人課程時段安排', partner: 'agency', member: 'baiyuche',
      desc: '四人的個人課程（聲樂、樂器、語言）要排進空檔，不能擠掉休息和團體練習。',
      result: '課程都排進去了。白予澈確認自己的鋼琴課時間後說：「安排得很好，謝謝。」' },
    { id: 'train-rest', title: '體能與休息節奏檢視', partner: 'agency',
      desc: '看一下四人最近的體能和睡眠狀況，太累的週次要主動把行程放輕一點。',
      result: '檢視完了，下週有兩天行程放輕。高翔說：「休息也是訓練的一部分，妳懂這個，很好。」' }
  ]},
  { id: 'styling', name: '造型設計', lead: '唐小葵', focus: '服裝、妝髮與舞台形象', tasks: [
    { id: 'style-fitting', title: '下次舞台造型試裝安排', partner: 'stage', member: 'lujin',
      desc: '新造型的試裝要排在排練空檔，尺寸不合的當場改，不要等到演出前一天。',
      result: '試裝排好了。陸燼穿上新外套轉了一圈，挑眉：「嗯，這件可以，帥。」' },
    { id: 'style-backup', title: '服裝尺寸與備用方案確認', partner: 'finance', member: 'shenluheng',
      desc: '四人的尺寸表更新一遍，每套造型都要有一套備用，現場出狀況才有得換。',
      result: '尺寸和備用方案都確認了。沈律衡試了備用那套，點頭：「合身。可以。」' },
    { id: 'style-hair', title: '妝髮團隊時段協調', partner: 'agency',
      desc: '演出日的妝髮順序要排好，誰先誰後看上場順序，不要四個人同時擠在鏡子前。',
      result: '順序排好了，每個人都有充足的時間。唐小葵笑著說：「這次大家都能漂漂亮亮上場。」' }
  ]},
  { id: 'finance', name: '財務行政', lead: '梁承岳', focus: '預算明細、費用與付款節點', tasks: [
    { id: 'fin-budget', title: '企劃預算明細核對', partner: 'marketing',
      desc: '把本期企劃的預算明細逐項核對，花在哪、還剩多少，要讓每一筆都說得清楚。',
      result: '明細核完了，每一筆都對得上。梁承岳推了推眼鏡：「帳目清楚，合作起來最舒服。」' },
    { id: 'fin-travel', title: '交通與住宿費用整理', partner: 'agency',
      desc: '下次外地演出的交通和住宿先訂好，費用整理成表，成員的休息品質不能省。',
      result: '交通住宿都安排好了，房間安靜、離場館近，四人下車就能好好休息。' },
    { id: 'fin-settle', title: '成員個人活動結算單確認', partner: 'legal', member: 'shenluheng',
      desc: '個人活動的結算單要逐張確認，金額和合約對得上，再送交成員本人過目。',
      result: '結算單確認完了。沈律衡看完簽了名：「數字沒問題。辛苦了。」' }
  ]},
  { id: 'legal', name: '法務', lead: '許言寧', focus: '合約、授權與權益保護', tasks: [
    { id: 'legal-brand', title: '品牌合約條款初審', partner: 'marketing',
      desc: '新品牌合作的合約先初審一遍，使用範圍、期限和成員肖像權都要看清楚。',
      result: '初審完了，有兩條需要再談，已經標出來。許言寧說：「先看清楚，才不會事後吃虧。」' },
    { id: 'legal-image', title: '肖像授權範圍確認', partner: 'agency', member: 'lujin',
      desc: '確認這次拍攝的肖像授權用在哪、用到什麼時候，超出範圍的要另外取得同意。',
      result: '授權範圍確認好了，寫得清清楚楚。陸燼聳聳肩：「我的臉，妳看著辦，我信妳。」' },
    { id: 'legal-insure', title: '活動保險文件整理', partner: 'finance',
      desc: '下次大型活動的保險文件先整理好，保障範圍涵蓋成員和工作人員，不要漏。',
      result: '保險文件齊了，保障範圍確認無誤。大家出門工作，心裡都踏實一點。' }
  ]}
];
var APPROACHES = [
  ['lead', '親自跟進', '妳陪著部門把事情做完，信任漲得快，也累積妳的經紀能力。'],
  ['delegate', '交部門主導', '相信專業，妳只確認結果；部門的自主性會慢慢長出來。'],
  ['collab', '跨部門協作', '拉建議的夥伴部門一起做，兩邊信任和默契一起漲。']
];

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function deptById(id) { return DEPTS.filter(function (d) { return d.id === id; })[0] || null; }
function taskById(id) {
  for (var i = 0; i < DEPTS.length; i++) {
    var t = DEPTS[i].tasks.filter(function (x) { return x.id === id; })[0];
    if (t) return { dept: DEPTS[i], task: t };
  }
  return null;
}
function taipeiToday(now) {
  return new Date((now || Date.now()) + 288e5).toISOString().slice(0, 10);
}
function weekKeyOf(dateStr) {
  var d = new Date((dateStr || taipeiToday()) + 'T00:00:00Z');
  if (isNaN(d)) d = new Date(taipeiToday() + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); /* 週一 */
  return d.toISOString().slice(0, 10);
}
function weekNo(weekKey) {
  return Math.floor(new Date(weekKey + 'T00:00:00Z').getTime() / 604800000);
}
/* 每週每部門輪替 1 件任務（確定性，不用隨機、重整不刷） */
function offersForWeek(weekKey) {
  var wn = weekNo(weekKey);
  return DEPTS.map(function (d, i) {
    var idx = ((wn + i) % d.tasks.length + d.tasks.length) % d.tasks.length;
    return { deptId: d.id, taskId: d.tasks[idx].id };
  });
}
function trustLevel(v) {
  var lv = 0;
  CONFIG.trustLevels.forEach(function (t, i) { if ((v || 0) >= t) lv = i; });
  return { level: lv, name: CONFIG.trustNames[lv],
    next: lv + 1 < CONFIG.trustLevels.length ? CONFIG.trustLevels[lv + 1] : null };
}

function defaults() {
  var d = { schema: 1, owner: null, byOwner: {}, week: '', capacityUsed: 0,
    trust: {}, autonomy: {}, synergy: 0, skill: 0, completed: 0,
    active: {}, doneThisWeek: {}, history: [], memories: [], milestones: [] };
  DEPTS.forEach(function (x) { d.trust[x.id] = 0; d.autonomy[x.id] = 0; });
  return d;
}
function sanitize(raw) {
  var d = defaults();
  if (!isObj(raw)) return d;
  if (typeof raw.owner === 'string') d.owner = raw.owner;
  if (isObj(raw.byOwner)) d.byOwner = raw.byOwner;
  if (typeof raw.week === 'string') d.week = raw.week;
  ['capacityUsed', 'synergy', 'skill', 'completed'].forEach(function (k) {
    if (typeof raw[k] === 'number' && isFinite(raw[k])) d[k] = Math.max(0, raw[k] | 0);
  });
  DEPTS.forEach(function (x) {
    if (isObj(raw.trust) && typeof raw.trust[x.id] === 'number')
      d.trust[x.id] = Math.max(0, raw.trust[x.id]);
    if (isObj(raw.autonomy) && typeof raw.autonomy[x.id] === 'number')
      d.autonomy[x.id] = Math.max(0, raw.autonomy[x.id]);
  });
  if (isObj(raw.active)) d.active = raw.active;
  if (isObj(raw.doneThisWeek)) d.doneThisWeek = raw.doneThisWeek;
  if (Array.isArray(raw.history)) d.history = raw.history.slice(-200);
  if (Array.isArray(raw.memories)) d.memories = raw.memories.slice(-200);
  if (Array.isArray(raw.milestones)) d.milestones = raw.milestones;
  return d;
}
/* 與 index/gap456/core/owner-isolation 同一 playerKeyFor 演算法 */
function playerKeyFor(name) {
  name = String(name || '').trim();
  if (!name) return 'guest';
  var h = 0;
  for (var i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  return 'p' + (h >>> 0).toString(36) + '-' + encodeURIComponent(name).slice(0, 24);
}
function readJSON(storage, key) {
  try { var v = storage.getItem(key); return v ? JSON.parse(v) : null; }
  catch (e) { return null; }
}
function currentOwner(storage) {
  if (global.AstraOwnerIsolation && global.AstraOwnerIsolation.currentOwner) {
    try { return global.AstraOwnerIsolation.currentOwner(storage); } catch (e) {}
  }
  var main = readJSON(storage, MAIN_SAVE_KEY);
  return playerKeyFor(main && main.player && main.player.name);
}
/* 唯讀 core 世界線：該成員是否已交往（fail-closed，讀不到就當沒有） */
function isLover(storage, memberId) {
  var core = readJSON(storage, CORE_KEY);
  var w = core && isObj(core.worldlines) && core.worldlines[memberId];
  return !!(w && w.confession === 'accepted');
}

function createStore(storage) {
  var S = sanitize(readJSON(storage, KEY));
  function save() {
    try { storage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }
  /* 玩家隔離：換玩家時舊進度封存進 byOwner、不刪除、不串檔；
     切回原玩家原樣還原（比照 core 戀愛世界線作法） */
  function ensureOwner() {
    var owner = currentOwner(storage);
    if (!S.owner) { S.owner = owner; save(); return; }
    if (S.owner === owner) return;
    var snapshot = sanitize(S); delete snapshot.byOwner;
    S.byOwner[S.owner] = snapshot;
    var restored = S.byOwner[owner] ? sanitize(S.byOwner[owner]) : defaults();
    restored.byOwner = S.byOwner; restored.owner = owner;
    S = restored; save();
  }
  function ensureWeek(dateStr) {
    var wk = weekKeyOf(dateStr);
    if (S.week === wk) return { refreshed: false, week: wk };
    var first = !S.week;
    S.week = wk; S.capacityUsed = 0; S.doneThisWeek = {}; S.active = {};
    save();
    return { refreshed: !first, week: wk, adopted: first };
  }
  function offers(dateStr) {
    ensureOwner(); ensureWeek(dateStr);
    return offersForWeek(S.week).map(function (o) {
      var found = taskById(o.taskId);
      return { dept: found.dept, task: found.task,
        status: S.doneThisWeek[o.taskId] ? 'done'
          : (S.active[o.taskId] ? 'active' : 'open') };
    });
  }
  function capacityLeft() {
    return Math.max(0, CONFIG.weeklyCapacity - S.capacityUsed);
  }
  function startTask(taskId, dateStr) {
    ensureOwner(); ensureWeek(dateStr);
    var found = taskById(taskId);
    if (!found) return { ok: false, msg: '找不到這件任務。' };
    if (S.doneThisWeek[taskId])
      return { ok: false, msg: '「' + found.task.title + '」這週已經完成了，下週會有新的任務。' };
    if (S.active[taskId])
      return { ok: false, msg: '「' + found.task.title + '」已經在進行中，選個做法把它做完吧。' };
    if (!offersForWeek(S.week).some(function (o) { return o.taskId === taskId; }))
      return { ok: false, msg: '這件任務不是本週排到的，下週一會輪到新的安排。' };
    if (capacityLeft() <= 0)
      return { ok: false, msg: '這週的部門協作已經排滿了。剩下的下週再說，先讓大家喘口氣。' };
    S.active[taskId] = { deptId: found.dept.id, startedAt: dateStr || taipeiToday() };
    save();
    return { ok: true, msg: '已接下「' + found.task.title + '」（' + found.dept.name +
      '・' + found.dept.lead + '）。選一種做法，我們把它做完。' };
  }
  function dropTask(taskId) {
    ensureOwner();
    var found = taskById(taskId);
    if (!found || !S.active[taskId])
      return { ok: false, msg: '這件任務目前不在進行中。' };
    delete S.active[taskId]; save();
    return { ok: true, msg: '先把「' + found.task.title + '」放下，之後想做再接回來，不會有任何影響。' };
  }
  function completeTask(taskId, approach, dateStr) {
    ensureOwner(); ensureWeek(dateStr);
    var found = taskById(taskId);
    if (!found) return { ok: false, msg: '找不到這件任務。' };
    if (!CONFIG.approachFx[approach])
      return { ok: false, msg: '先選一種做法：親自跟進、交部門主導，或跨部門協作。' };
    if (S.doneThisWeek[taskId])
      return { ok: false, msg: '「' + found.task.title + '」這週已經完成了。' };
    if (!S.active[taskId])
      return { ok: false, msg: '先接下「' + found.task.title + '」，排進這週的安排，再來完成它。' };
    if (capacityLeft() <= 0)
      return { ok: false, msg: '這週的部門協作已經排滿了，下週再繼續。' };
    var fx = CONFIG.approachFx[approach];
    var dept = found.dept, task = found.task;
    var partner = deptById(task.partner);
    var before = trustLevel(S.trust[dept.id]);
    S.trust[dept.id] += fx.trust;
    if (fx.partnerTrust && partner) S.trust[partner.id] += fx.partnerTrust;
    S.autonomy[dept.id] += fx.autonomy;
    S.synergy += fx.synergy; S.skill += fx.skill;
    S.completed += 1; S.capacityUsed += 1;
    delete S.active[taskId]; S.doneThisWeek[taskId] = true;
    var today = dateStr || taipeiToday();
    var entry = { at: today, week: S.week, deptId: dept.id, taskId: taskId,
      title: task.title, approach: approach, result: task.result };
    S.history.push(entry);
    if (S.history.length > 200) S.history = S.history.slice(-200);
    var lines = [task.result];
    if (task.member && MEMBERS[task.member]) {
      var memText = MEMBERS[task.member] + '因為「' + task.title + '」和妳多了一段工作上的日常。';
      S.memories.push({ at: today, memberId: task.member, text: memText });
      if (S.memories.length > 200) S.memories = S.memories.slice(-200);
      /* 交往後私下反應：只給玩家看，不公開、不改戀愛狀態 */
      if (isLover(storage, task.member)) lines.push(LOVER_LINE[task.member]);
    }
    var after = trustLevel(S.trust[dept.id]);
    if (after.level > before.level)
      lines.push(dept.name + '和妳的合作關係提升為「' + after.name + '」。');
    CONFIG.milestones.forEach(function (m) {
      var val = m.kind === 'synergy' ? S.synergy : S.completed;
      if (val >= m.at && S.milestones.indexOf(m.id) < 0) {
        S.milestones.push(m.id); lines.push(m.text);
      }
    });
    save();
    return { ok: true, msg: lines.join('\n'), entry: entry,
      trust: S.trust[dept.id], capacityLeft: capacityLeft() };
  }
  return {
    state: function () { ensureOwner(); return S; },
    offers: offers, startTask: startTask, dropTask: dropTask,
    completeTask: completeTask, capacityLeft: capacityLeft,
    ensureWeek: ensureWeek
  };
}

var api = { KEY: KEY, CONFIG: CONFIG, DEPTS: DEPTS, APPROACHES: APPROACHES,
  MEMBERS: MEMBERS, defaults: defaults, sanitize: sanitize,
  weekKeyOf: weekKeyOf, offersForWeek: offersForWeek, trustLevel: trustLevel,
  taskById: taskById, deptById: deptById, playerKeyFor: playerKeyFor,
  createStore: createStore, open: function () {} };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraDeptOps = api;
if (typeof document === 'undefined') return;

/* ---------- browser layer ---------- */
var store = createStore(global.localStorage);
function esc(s) { return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
  return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var css = document.createElement('style');
css.textContent =
'#ado-panel{position:fixed;inset:0;background:rgba(10,6,28,.72);z-index:99993;display:none;align-items:flex-start;justify-content:center;padding:44px 10px 10px;box-sizing:border-box}' +
'#ado-card{background:#171031;color:#f2edff;border:1px solid #6b57c9;border-radius:16px;width:min(980px,100%);max-height:calc(100dvh - 64px);overflow:auto;padding:16px;box-sizing:border-box}' +
'.ado-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.ado-tab{background:#2a1d5c;color:#e8e0ff;border:1px solid #6b57c9;border-radius:999px;padding:8px 14px;cursor:pointer}.ado-tab.on{background:#6b57c9;color:#fff}' +
'.ado-grid{display:grid;grid-template-columns:1fr;gap:10px}@media(min-width:640px){.ado-grid{grid-template-columns:1fr 1fr}}' +
'.ado-box{background:#1f1740;border:1px solid #463a7d;border-radius:12px;padding:12px}.ado-muted{color:#b9aede;font-size:14px;line-height:1.6;white-space:pre-line}' +
'.ado-act{background:#3a2c72;color:#fff;border:1px solid #8a76e8;border-radius:10px;padding:8px 12px;margin:4px 4px 0 0;cursor:pointer;min-height:40px}.ado-act[disabled]{opacity:.45}' +
'.ado-bar{height:8px;background:#2a1d5c;border-radius:99px;overflow:hidden}.ado-bar i{display:block;height:100%;background:linear-gradient(90deg,#8a76e8,#e8b45a)}';
document.head.appendChild(css);
var panel = document.createElement('div');
panel.id = 'ado-panel'; panel.setAttribute('role', 'dialog');
panel.setAttribute('aria-label', '部門協作');
panel.innerHTML = '<div id="ado-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
  '<h2 style="margin:0">部門協作</h2><button class="ado-act" id="ado-close">關閉</button></div>' +
  '<p class="ado-muted">星蝕方舟娛樂・八部門工作台。妳的直屬主管是林知夏。</p>' +
  '<div class="ado-tabs" id="ado-tabs"></div><div id="ado-body"></div>' +
  '<p class="ado-muted" id="ado-msg" role="status"></p></div>';
document.body.appendChild(panel);
panel.querySelector('#ado-close').onclick = function () { panel.style.display = 'none'; };
panel.addEventListener('click', function (e) { if (e.target === panel) panel.style.display = 'none'; });
var TABS = [['week', '本週任務'], ['depts', '八部門'], ['review', '回顧紀事']];
var cur = 'week';
function msg(t) { panel.querySelector('#ado-msg').textContent = t; }
function render() {
  var t = panel.querySelector('#ado-tabs'); t.innerHTML = '';
  TABS.forEach(function (x) {
    var b = document.createElement('button');
    b.className = 'ado-tab' + (cur === x[0] ? ' on' : ''); b.textContent = x[1];
    b.onclick = function () { cur = x[0]; render(); }; t.appendChild(b);
  });
  var body = panel.querySelector('#ado-body');
  var S = store.state();
  if (cur === 'week') {
    var left = store.capacityLeft();
    body.innerHTML = '<h3>本週部門任務</h3><p class="ado-muted">這週還能完成 ' + left +
      ' 件（每週 ' + CONFIG.weeklyCapacity + ' 件，沒做完不會有任何懲罰，下週一自然輪替新的任務）。' +
      '部門協作不影響好感與星墨。</p><div class="ado-grid">' +
      store.offers().map(function (o) {
        var partner = deptById(o.task.partner);
        var head = o.dept.name + '・' + o.dept.lead + '｜' + o.task.title;
        var desc = o.task.desc + (o.task.member ? '（相關成員：' + MEMBERS[o.task.member] + '）' : '') +
          (partner ? ' 建議協作部門：' + partner.name + '。' : '');
        var actions = '';
        if (o.status === 'done') actions = '<p class="ado-muted">✓ 本週已完成</p>';
        else if (o.status === 'active') {
          actions = APPROACHES.map(function (a) {
            return '<button class="ado-act" data-done="' + o.task.id + '" data-approach="' + a[0] +
              '" title="' + esc(a[2]) + '">' + a[1] + '</button>';
          }).join('') + '<button class="ado-act" data-drop="' + o.task.id + '">先放下</button>';
        } else {
          actions = '<button class="ado-act" data-start="' + o.task.id + '"' +
            (left <= 0 ? ' disabled' : '') + '>接下這件任務</button>';
        }
        return '<div class="ado-box"><h4 style="margin:0 0 6px">' + esc(head) +
          '</h4><p class="ado-muted">' + esc(desc) + '</p>' + actions + '</div>';
      }).join('') + '</div>';
    body.querySelectorAll('[data-start]').forEach(function (x) {
      x.onclick = function () { msg(store.startTask(x.dataset.start).msg); render(); };
    });
    body.querySelectorAll('[data-drop]').forEach(function (x) {
      x.onclick = function () { msg(store.dropTask(x.dataset.drop).msg); render(); };
    });
    body.querySelectorAll('[data-done]').forEach(function (x) {
      x.onclick = function () {
        msg(store.completeTask(x.dataset.done, x.dataset.approach).msg); render();
      };
    });
  } else if (cur === 'depts') {
    body.innerHTML = '<h3>公司八部門</h3><div class="ado-grid">' + DEPTS.map(function (d) {
      var lv = trustLevel(S.trust[d.id]);
      var pct = lv.next ? Math.min(100, S.trust[d.id] / lv.next * 100) : 100;
      return '<div class="ado-box"><h4 style="margin:0 0 6px">' + esc(d.name) + '・' + esc(d.lead) +
        '</h4><p class="ado-muted">' + esc(d.focus) + '<br>合作關係：' + lv.name +
        '（信任 ' + S.trust[d.id] + (lv.next ? '／下一級 ' + lv.next : '，已是最高級') +
        '）・部門自主性 ' + S.autonomy[d.id] + '</p>' +
        '<div class="ado-bar"><i style="width:' + pct + '%"></i></div></div>';
    }).join('') + '</div><p class="ado-muted">跨部門默契 ' + S.synergy +
      '・經紀能力累積 ' + S.skill + '・累計完成部門任務 ' + S.completed + ' 件。</p>';
  } else {
    var hist = S.history.slice(-20).reverse();
    var mems = S.memories.slice(-20).reverse();
    body.innerHTML = '<h3>協作回顧</h3>' + (hist.length ? hist.map(function (h) {
        var d = deptById(h.deptId);
        var ap = APPROACHES.filter(function (a) { return a[0] === h.approach; })[0];
        return '<div class="ado-box" style="margin-bottom:10px"><h4 style="margin:0 0 6px">' +
          esc(h.at) + '｜' + esc(d ? d.name : '') + '・' + esc(h.title) + '（' +
          esc(ap ? ap[1] : h.approach) + '）</h4><p class="ado-muted">' + esc(h.result) + '</p></div>';
      }).join('') : '<p class="ado-muted">還沒有完成的部門任務。從「本週任務」接下第一件吧。</p>') +
      '<h3>與成員的日常記憶</h3>' + (mems.length ? '<p class="ado-muted">' +
        mems.map(function (m) { return esc(m.at) + '　' + esc(m.text); }).join('\n') + '</p>'
        : '<p class="ado-muted">完成與成員相關的部門任務後，這裡會留下你們的日常。</p>');
  }
}
function openPanel() { cur = 'week'; panel.style.display = 'flex'; render(); }
function inject() {
  if (document.getElementById('ado-entry')) return;
  var host = document.getElementById('ab3-tabs'); if (!host) return;
  var b = document.createElement('button');
  b.id = 'ado-entry'; b.className = 'ab3-tab'; b.textContent = '部門協作';
  b.onclick = openPanel; host.appendChild(b);
}
var q = false;
new MutationObserver(function () {
  if (q) return; q = true; setTimeout(function () { q = false; inject(); }, 400);
}).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', inject);
setTimeout(inject, 1000);
api.open = openPanel;
})(typeof window !== 'undefined' ? window : globalThis);
