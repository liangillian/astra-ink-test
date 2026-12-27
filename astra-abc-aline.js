/* ASTRA:INK ABC整合 A線（2026-12-21，測試服本機，未部署、未標驗收）
   獨立新模組，不覆蓋平行線：經營邀約階段機／八部門自主授權／跨部門企劃／
   NPC canon-DRAFT／日常串聯／統一記憶三層（後端權威）／關係資格／產業六階段。
   邊界：正式服不動、零付費、不重置、不刪、不回收已合法取得、無劇透；
   不碰星墨抽卡經濟與 B-lite 數值（只唯讀引用其規則於模擬）；獨立存檔鍵。
   數值為可配置候選（candidate），非最終平衡。 */
(function (global) {
'use strict';
var KEY = 'astra-abc-aline-v1';
var MEMBERS = [
  { id: 'lujin', name: '陸燼', likes: ['舞台', '搖滾', '夜生活'] },
  { id: 'baiyuche', name: '白予澈', likes: ['古典', '製作', '品味'] },
  { id: 'xiayaoan', name: '夏曜安', likes: ['綜藝', '舞蹈', '粉絲互動'] },
  { id: 'shenluheng', name: '沈律衡', likes: ['商業', '訪談', '策略'] }
];
var MEMBER_IDS = MEMBERS.map(function (m) { return m.id; });
function nameOf(id) { var m = MEMBERS.filter(function (x) { return x.id === id; })[0]; return m ? m.name : id; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }

/* ============ 1. 經營邀約階段機 ============
   offered → accepted → preparing → in_progress → completed / cancelled
   接受不結算：報酬/曝光/粉絲只在 completed 以冪等鍵入帳一次；
   取消不回收已合法取得、不扣分；長期合約跨週保留（rollover 不刪）。 */
var OFFER_TIERS = [
  { tier: 1, name: '新人邀約', needStage: 0 }, { tier: 2, name: '成長邀約', needStage: 1 },
  { tier: 3, name: '品牌邀約', needStage: 2 }, { tier: 4, name: '大型邀約', needStage: 3 },
  { tier: 5, name: '年度代表邀約', needStage: 4 }
];
var TRANSITIONS = {
  offered: ['accepted', 'cancelled'], accepted: ['preparing', 'cancelled'],
  preparing: ['in_progress', 'cancelled'], in_progress: ['completed', 'cancelled'],
  completed: [], cancelled: []
};
function evaluateOffer(offer, ctx) {
  ctx = ctx || {};
  var members = offer.memberIds || [];
  var fatigue = ctx.fatigue || {};
  var avgFatigue = members.length ? members.reduce(function (a, id) { return a + (fatigue[id] || 0); }, 0) / members.length : 0;
  var willingness = members.map(function (id) {
    var m = MEMBERS.filter(function (x) { return x.id === id; })[0];
    var fit = m && (offer.tags || []).some(function (t) { return m.likes.indexOf(t) >= 0; }) ? 25 : 0;
    return { memberId: id, score: clamp(55 + fit - Math.max(0, (fatigue[id] || 0) - 60), 0, 100) };
  });
  var conflicts = (ctx.schedule || []).filter(function (s) {
    return s.slot === offer.slot && members.some(function (id) { return (s.memberIds || []).indexOf(id) >= 0; });
  }).map(function (s) { return s.title; });
  var fanFit = clamp((offer.fanFit || 50) + ((offer.tags || []).indexOf('粉絲互動') >= 0 ? 10 : 0), 0, 100);
  return {
    reward: offer.reward || 0, exposure: offer.exposure || 0,
    fatigueCost: offer.fatigueCost || 10, avgFatigue: Math.round(avgFatigue),
    fanFit: fanFit, willingness: willingness, conflicts: conflicts,
    restAdvice: avgFatigue >= 70 ? '建議先安排休息再接，或改派狀態較好的成員' :
      avgFatigue >= 50 ? '可接，但完成後應排休' : '狀態良好',
    blocked: conflicts.length > 0,
    score: Math.round((offer.reward || 0) / 10 + (offer.exposure || 0) + fanFit / 2 -
      (offer.fatigueCost || 10) - Math.max(0, avgFatigue - 60))
  };
}

/* ============ 2. 八部門自主授權 ============
   每部門授權模式：view（只查看，部門自主）／adjust（調整方針）／
   intervene（親自介入，耗注意力）。情境差異使無永遠最優：
   危機介入最佳、平穩自主最佳（省注意力且部門成長）、轉型調整方針最佳。 */
var DEPTS = [
  { id: 'agency', name: '藝人經紀', lead: '林知夏', leadCanon: true, style: '俐落統籌，先排休息再排工作' },
  { id: 'music', name: '音樂製作', lead: '程曼音', leadCanon: false, style: '作品優先，細節不妥協' },
  { id: 'marketing', name: '行銷企劃', lead: '方以諾', leadCanon: false, style: '節奏感強，懂粉絲情緒' },
  { id: 'stage', name: '演出製作', lead: '高允書', leadCanon: false, style: '現場至上，備案永遠多一份' },
  { id: 'training', name: '藝人培訓', lead: '沈知遙', leadCanon: false, style: '嚴格但護短，進度看長期' },
  { id: 'styling', name: '造型設計', lead: '顧以棠', leadCanon: false, style: '審美敏銳，不跟風' },
  { id: 'finance', name: '財務行政', lead: '陸衡之', leadCanon: false, style: '數字說話，預算留緩衝' },
  { id: 'legal', name: '法務', lead: '江聿舟', leadCanon: false, style: '條款逐字看，風險先講' }
];
var SITUATIONS = ['steady', 'comeback', 'crisis', 'festival', 'transition'];
/* payoff[情境][模式] = { outcome 成果, growth 部門成長, attention 注意力成本 } */
var DEPT_PAYOFF = {
  steady:     { view: { outcome: 8, growth: 3, attention: 0 }, adjust: { outcome: 8, growth: 2, attention: 1 }, intervene: { outcome: 9, growth: 0, attention: 3 } },
  comeback:   { view: { outcome: 7, growth: 2, attention: 0 }, adjust: { outcome: 10, growth: 2, attention: 1 }, intervene: { outcome: 10, growth: 0, attention: 3 } },
  crisis:     { view: { outcome: 4, growth: 1, attention: 0 }, adjust: { outcome: 7, growth: 1, attention: 1 }, intervene: { outcome: 13, growth: 1, attention: 3 } },
  festival:   { view: { outcome: 9, growth: 3, attention: 0 }, adjust: { outcome: 9, growth: 2, attention: 1 }, intervene: { outcome: 9, growth: 0, attention: 3 } },
  transition: { view: { outcome: 5, growth: 2, attention: 0 }, adjust: { outcome: 10, growth: 3, attention: 1 }, intervene: { outcome: 8, growth: 0, attention: 3 } }
};
function deptNet(situation, mode, trust) {
  var p = DEPT_PAYOFF[situation][mode];
  var trustBonus = mode === 'view' ? Math.floor((trust || 0) / 10) : 0; /* 信任高時自主更可靠 */
  return p.outcome + trustBonus + p.growth - p.attention * 2;
}
function npcLine(deptId, trust, situation) {
  var d = DEPTS.filter(function (x) { return x.id === deptId; })[0];
  if (!d) return '';
  var tier = trust >= 20 ? 'core' : trust >= 7 ? 'trusted' : trust >= 3 ? 'familiar' : 'new';
  var lines = {
    new: d.lead + '（' + d.name + '）：「流程我先照規格走，有需要調整再跟我說。」',
    familiar: d.lead + '（' + d.name + '）：「這週的安排我排好了，妳看一眼就好。」',
    trusted: d.lead + '（' + d.name + '）：「我先做了判斷，理由寫在紀錄裡，妳不同意我再改。」',
    core: d.lead + '（' + d.name + '）：「放心交給我。妳去陪他們，這邊我盯著。」'
  };
  return lines[tier] + (situation === 'crisis' ? '（危機情境：建議親自介入確認）' : '');
}
/* DRAFT NPC 不自動 canon：只有製作人明確批准才轉正，系統永不自行呼叫成功 */
function promoteNpc(deptId, producerApproved) {
  var d = DEPTS.filter(function (x) { return x.id === deptId; })[0];
  if (!d) return { ok: false, msg: '找不到部門' };
  if (d.leadCanon) return { ok: true, already: true, status: 'CANON' };
  if (!producerApproved) return { ok: false, status: 'DRAFT', msg: 'DRAFT 人物未經製作人批准，不自動轉為 canon' };
  return { ok: true, status: 'CANON', msg: '製作人批准後轉正（由製作流程登記，本模組不改寫設定檔）' };
}

/* ============ 3. 跨部門企劃 ============
   專輯/回歸/品牌/演唱會/節慶/公關；只用需要的部門（不強迫八部門），
   階段有前置、跨週保留、成果影響聲望/粉絲/部門信任，歷史留存。 */
var PROJECT_TEMPLATES = {
  album:   { name: '專輯企劃', stages: [
    { id: 'concept', name: '概念與選曲', depts: ['music', 'agency'] },
    { id: 'produce', name: '製作錄音', depts: ['music', 'training'] },
    { id: 'visual', name: '視覺與造型', depts: ['styling', 'marketing'] },
    { id: 'release', name: '發行與宣傳', depts: ['marketing', 'legal', 'finance'] } ] },
  comeback:{ name: '回歸企劃', stages: [
    { id: 'teaser', name: '預告節奏', depts: ['marketing'] },
    { id: 'stage-prep', name: '舞台準備', depts: ['stage', 'training', 'styling'] },
    { id: 'promo', name: '宣傳期行程', depts: ['agency', 'marketing'] },
    { id: 'review', name: '成果回顧與休假', depts: ['agency'] } ] },
  brand:   { name: '品牌合作', stages: [
    { id: 'vet', name: '品牌審核與條款', depts: ['legal', 'finance'] },
    { id: 'shoot', name: '拍攝與素材', depts: ['styling', 'marketing'] },
    { id: 'launch', name: '上線與粉絲活動', depts: ['marketing', 'agency'] } ] },
  concert: { name: '演唱會企劃', stages: [
    { id: 'plan', name: '場館與曲目', depts: ['stage', 'music', 'finance'] },
    { id: 'rehearse', name: '排練', depts: ['stage', 'training'] },
    { id: 'show', name: '正式演出', depts: ['stage', 'agency', 'styling'] },
    { id: 'wrap', name: '結案與紀事', depts: ['finance', 'marketing'] } ] },
  festival:{ name: '節慶活動', stages: [
    { id: 'theme', name: '主題企劃', depts: ['marketing', 'music'] },
    { id: 'event', name: '活動執行', depts: ['stage', 'agency'] } ] },
  pr:      { name: '公關企劃', stages: [
    { id: 'assess', name: '輿情評估', depts: ['marketing', 'legal'] },
    { id: 'respond', name: '回應與後續', depts: ['agency', 'marketing'] } ] }
};

/* ============ 4. 產業六階段 ============
   未出道不提前：榜單/粉絲俱樂部/新聞熱度在出道前一律關閉；
   已合法取得（作品/紀錄/粉絲里程碑）不因階段停滯或回退被回收。 */
var INDUSTRY_STAGES = [
  { id: 'predebut', name: '出道準備', gates: { charts: false, fanclub: false, news: false, schedule: 'training' } },
  { id: 'debut', name: '出道期', gates: { charts: true, fanclub: true, news: true, schedule: 'debut' } },
  { id: 'growth', name: '成長期', gates: { charts: true, fanclub: true, news: true, schedule: 'regular' } },
  { id: 'comeback-cycle', name: '回歸循環期', gates: { charts: true, fanclub: true, news: true, schedule: 'comeback' } },
  { id: 'peak', name: '巔峰期', gates: { charts: true, fanclub: true, news: true, schedule: 'tour' } },
  { id: 'legacy', name: '長青期', gates: { charts: true, fanclub: true, news: true, schedule: 'legacy' } }
];

/* ============ 5. 統一記憶三層 ============
   近期(30天)/長期/永久紀事；多來源整合去重；提取依人物/世界線/知情/
   時間/話題，配額上限、近期用過降權不反覆；私人戀愛不流入他人/群聊/
   夢境；夢境與歷史分開（realm）；後端權威：client promptContext 不可信，
   權威提取只吃伺服器條目，客戶端宣稱一律丟棄重算。 */
var MEMORY_SOURCES = ['chat', 'story', 'gift', 'work', 'city', 'home', 'dept', 'dream', 'romance', 'system'];
var CHRONICLE_KINDS = ['milestone', 'confession', 'anniversary', 'debut', 'major'];
function memoryTier(entry, today) {
  if (entry.pinned || CHRONICLE_KINDS.indexOf(entry.kind) >= 0) return 'permanent';
  var days = (Date.parse(today) - Date.parse(entry.date)) / 86400000;
  return days <= 30 ? 'recent' : 'longterm';
}
function normalizeMemory(raw) {
  if (!isObj(raw) || !raw.text) return null;
  var e = {
    id: raw.id || 'mem-' + hash([raw.source, raw.memberId, raw.date, raw.text].join('|')),
    source: MEMORY_SOURCES.indexOf(raw.source) >= 0 ? raw.source : 'system',
    kind: raw.kind || 'note', text: String(raw.text).slice(0, 300),
    date: raw.date || '1970-01-01', memberId: raw.memberId || null,
    present: Array.isArray(raw.present) ? raw.present.slice() : (raw.memberId ? [raw.memberId] : []),
    visibility: ['private', 'present', 'public', 'romance'].indexOf(raw.visibility) >= 0 ? raw.visibility : 'present',
    worldline: raw.worldline || 'common', realm: raw.realm === 'dream' ? 'dream' : 'history',
    topics: Array.isArray(raw.topics) ? raw.topics.slice(0, 5) : [],
    importance: clamp(Number(raw.importance) || 1, 1, 5), pinned: !!raw.pinned,
    dedupKey: hash(String(raw.text).replace(/\s+/g, '') + '|' + (raw.memberId || '') + '|' + raw.date)
  };
  return e;
}
function extractMemory(entries, query) {
  /* query: {memberId, worldline, channel:'private'|'group'|'dream', topics, today, usedIds, cap} */
  var cap = query.cap || 6, used = {};
  (query.usedIds || []).forEach(function (id) { used[id] = true; });
  var quota = { recent: 3, longterm: 3, permanent: 2 }, taken = { recent: 0, longterm: 0, permanent: 0 };
  var scored = entries.map(function (e) {
    /* 知情隔離 */
    if (query.channel === 'dream' && e.realm !== 'dream') return null;
    if (query.channel !== 'dream' && e.realm === 'dream') return null; /* 夢境不混歷史 */
    if (e.visibility === 'romance') {
      if (query.channel !== 'private' || e.memberId !== query.memberId ||
          e.worldline !== query.worldline) return null;
    } else if (e.visibility === 'private' && e.memberId !== query.memberId) return null;
    else if (e.visibility === 'present' && query.memberId &&
             e.present.indexOf(query.memberId) < 0) return null;
    var tier = memoryTier(e, query.today);
    var ageDays = Math.max(0, (Date.parse(query.today) - Date.parse(e.date)) / 86400000);
    var topicHit = (e.topics || []).filter(function (t) { return (query.topics || []).indexOf(t) >= 0; }).length;
    var score = e.importance * 10 + topicHit * 15 + (tier === 'permanent' ? 8 : 0) -
      Math.min(20, ageDays / 10) - (used[e.id] ? 40 : 0); /* 用過降權，不反覆提 */
    return { e: e, tier: tier, score: score };
  }).filter(Boolean).sort(function (a, b) { return b.score - a.score; });
  var out = [];
  scored.forEach(function (s) {
    if (out.length >= cap || taken[s.tier] >= quota[s.tier]) return;
    taken[s.tier]++; out.push({ id: s.e.id, tier: s.tier, text: s.e.text, date: s.e.date, source: s.e.source });
  });
  return out;
}
/* 後端權威：丟棄客戶端 promptContext 宣稱，只用伺服器條目重算 */
function authoritativeContext(serverEntries, clientClaim, query) {
  var claimed = clientClaim && Array.isArray(clientClaim.memories) ? clientClaim.memories.length : 0;
  return { memories: extractMemory(serverEntries, query), source: 'server',
    clientClaimIgnored: claimed, note: 'promptContext 為本機預覽，權威以伺服器條目重算' };
}

/* ============ 6. 關係資格 100/150/250/400 ============
   資格門檻只解鎖「可以進入下一階段的資格」，不自動跳情感歷程：
   階段必須依序經歷（即使好感一次跳過多門檻）；資格一旦取得不削減；
   400 後持續累積；友情路線完整長期有效，不強制戀愛。 */
var RELATION_THRESHOLDS = [100, 150, 250, 400];
var RELATION_STAGES = ['相識', '熟悉', '信任', '心動資格', '告白資格'];
function relationState(affinity, experiencedStage, earnedQualifications) {
  var earned = (earnedQualifications || []).slice();
  RELATION_THRESHOLDS.forEach(function (t) {
    if (affinity >= t && earned.indexOf(t) < 0) earned.push(t); /* 只增不減 */
  });
  var eligibleStage = earned.length; /* 資格到第幾階 */
  var stage = clamp(experiencedStage || 0, 0, RELATION_STAGES.length - 1);
  return {
    affinity: affinity, earnedQualifications: earned.sort(function (a, b) { return a - b; }),
    eligibleStage: eligibleStage, stage: stage, stageName: RELATION_STAGES[stage],
    nextStageUnlocked: stage < eligibleStage, /* 有資格但仍須親自經歷下一段 */
    beyond400: Math.max(0, affinity - 400),
    friendshipComplete: true /* 未戀愛也有完整長期相處 */
  };
}
function advanceRelationStage(state) {
  if (!state.nextStageUnlocked) return { ok: false, msg: '資格未到或已是目前可經歷的最後階段' };
  return { ok: true, stage: state.stage + 1, msg: '依序進入「' + RELATION_STAGES[state.stage + 1] + '」，不跳段' };
}
/* 紀念日：四人各自世界線開始日；錯過可補慶、零懲罰不勒索 */
function anniversaryInfo(startDate, today, celebrated) {
  if (!startDate) return { started: false };
  var days = Math.floor((Date.parse(today) - Date.parse(startDate)) / 86400000);
  var milestones = [];
  for (var d = 100; d <= days; d += 100) milestones.push(d);
  for (var y = 365; y <= days; y += 365) if (milestones.indexOf(y) < 0) milestones.push(y);
  var due = milestones.filter(function (d) { return (celebrated || []).indexOf(d) < 0; });
  return { started: true, daysTogether: days, dueMilestones: due,
    makeupAllowed: true, penalty: 0,
    msg: due.length ? '有可以補慶的紀念日（' + due.join('、') + ' 天），想慶祝時再慶祝就好' : '今天也平穩地在一起' };
}

/* ============ 7. 日常串聯 ============
   城市/住所/休假/工作/部門/成員主動；私人（戀愛）不知情者不出現相關內容。 */
function dailyLinkage(ctx) {
  ctx = ctx || {};
  var events = [];
  var fatigue = ctx.fatigue || {};
  MEMBER_IDS.forEach(function (id) {
    if ((fatigue[id] || 0) >= 70) events.push({ kind: 'rest', memberId: id, visibility: 'present',
      text: nameOf(id) + '看起來累了，經紀人建議今天把行程放輕一點。' });
  });
  if (ctx.city) events.push({ kind: 'city', visibility: 'present',
    text: '今天在' + ctx.city + '有空檔，可以順路看看成員提過的那家店。' });
  if (ctx.atHome) events.push({ kind: 'home', visibility: 'present',
    text: '宿舍冰箱又被誰掃空了——晚點採買時順便問問四人想吃什麼。' });
  if (ctx.onVacation) events.push({ kind: 'vacation', visibility: 'present',
    text: '休假日：不排工作訊息，成員各自安排，妳也好好休息。' });
  (ctx.deptNotices || []).forEach(function (n) {
    events.push({ kind: 'dept', visibility: 'present', text: n });
  });
  /* 成員主動：只引用該成員知情的記憶；戀愛私人內容只給本人 */
  MEMBER_IDS.forEach(function (id) {
    var mem = extractMemory(ctx.memories || [], {
      memberId: id, worldline: ctx.worldlines && ctx.worldlines[id] || 'common',
      channel: 'private', topics: ctx.topics || [], today: ctx.today || '2026-12-21', cap: 1 });
    if (mem.length) events.push({ kind: 'proactive', memberId: id, visibility: 'private',
      text: nameOf(id) + '主動提起：「' + mem[0].text + '」' });
  });
  return events;
}

/* ============ Store ============ */
function defaults() {
  return { v: 1, owner: 'guest', week: null, offers: [], ledger: [], history: [],
    fatigue: {}, fame: 0, fans: 0, industryStage: 0, earnedRecords: [],
    deptMode: {}, deptTrust: {}, deptGrowth: {}, attention: 6,
    projects: [], memories: [], usedMemoryIds: [],
    relations: {}, anniversaries: {} };
}
function sanitize(raw) {
  var s = defaults(); if (!isObj(raw)) return s;
  Object.keys(s).forEach(function (k) { if (raw[k] !== undefined) s[k] = raw[k]; });
  if (!Array.isArray(s.offers)) s.offers = [];
  if (!Array.isArray(s.ledger)) s.ledger = [];
  if (!Array.isArray(s.projects)) s.projects = [];
  if (!Array.isArray(s.memories)) s.memories = [];
  if (!Array.isArray(s.history)) s.history = [];
  if (!Array.isArray(s.earnedRecords)) s.earnedRecords = [];
  s.industryStage = clamp(Number(s.industryStage) || 0, 0, INDUSTRY_STAGES.length - 1);
  return s;
}
function createStore(storage, opts) {
  opts = opts || {};
  var todayFn = opts.today || function () { return new Date().toISOString().slice(0, 10); };
  function load() {
    var raw = null; try { raw = JSON.parse(storage.getItem(KEY) || 'null'); } catch (e) {}
    var s = sanitize(raw);
    if (opts.owner && s.owner !== opts.owner) { s = defaults(); s.owner = opts.owner; }
    return s;
  }
  function save(s) { try { storage.setItem(KEY, JSON.stringify(s)); } catch (e) {} return s; }
  var S = load();
  function ledgerOnce(key, entry) {
    if (S.ledger.some(function (e) { return e.key === key; })) return false;
    S.ledger.push(Object.assign({ key: key, date: todayFn() }, entry)); return true;
  }
  return {
    state: function () { return S; },
    /* --- 邀約 --- */
    addOffer: function (offer) {
      var tier = OFFER_TIERS.filter(function (t) { return t.tier === (offer.tier || 1); })[0];
      if (tier && S.industryStage < tier.needStage)
        return { ok: false, msg: '產業階段未到，' + tier.name + '尚未解鎖（未出道不提前）' };
      var o = Object.assign({ id: offer.id || 'offer-' + hash(JSON.stringify(offer) + S.offers.length),
        status: 'offered', longTerm: !!offer.longTerm, createdWeek: S.week }, offer);
      S.offers.push(o); save(S); return { ok: true, offer: o };
    },
    evaluate: function (offerId, ctx) {
      var o = S.offers.filter(function (x) { return x.id === offerId; })[0];
      if (!o) return { ok: false, msg: '找不到邀約' };
      return { ok: true, evaluation: evaluateOffer(o, Object.assign({ fatigue: S.fatigue }, ctx || {})) };
    },
    transitionOffer: function (offerId, to) {
      var o = S.offers.filter(function (x) { return x.id === offerId; })[0];
      if (!o) return { ok: false, msg: '找不到邀約' };
      if ((TRANSITIONS[o.status] || []).indexOf(to) < 0)
        return { ok: false, msg: '不能從「' + o.status + '」直接到「' + to + '」，階段須依序進行' };
      o.status = to; o['at_' + to] = todayFn();
      var settled = null;
      if (to === 'completed') { /* 只有完成才結算，冪等一次 */
        var ev = evaluateOffer(o, { fatigue: S.fatigue });
        if (ledgerOnce('offer:' + o.id, { kind: 'offer-reward', amount: o.reward || 0, title: o.title })) {
          S.fame += o.exposure || 0; S.fans += Math.round(ev.fanFit / 5);
          (o.memberIds || []).forEach(function (id) {
            S.fatigue[id] = clamp((S.fatigue[id] || 0) + (o.fatigueCost || 10), 0, 100);
          });
          S.earnedRecords.push({ kind: 'offer', title: o.title, date: todayFn() });
          settled = { reward: o.reward || 0, exposure: o.exposure || 0, fanGain: Math.round(ev.fanFit / 5) };
        }
        S.history.push({ kind: 'offer-completed', title: o.title, date: todayFn() });
      }
      if (to === 'cancelled') S.history.push({ kind: 'offer-cancelled', title: o.title, date: todayFn(),
        note: '取消不扣分、不回收已取得' });
      save(S);
      return { ok: true, offer: o, settled: settled,
        msg: to === 'accepted' ? '已接受，尚未結算——完成後才入帳' : '已更新為 ' + to };
    },
    restMember: function (memberId) {
      S.fatigue[memberId] = clamp((S.fatigue[memberId] || 0) - 25, 0, 100); save(S);
      return { ok: true, fatigue: S.fatigue[memberId] };
    },
    rolloverWeek: function (week) { /* 跨週：長期/進行中保留，只更新週標記與自然恢復 */
      S.week = week;
      MEMBER_IDS.forEach(function (id) { S.fatigue[id] = clamp((S.fatigue[id] || 0) - 15, 0, 100); });
      S.attention = 6; save(S);
      return { ok: true, retained: S.offers.filter(function (o) {
        return ['accepted', 'preparing', 'in_progress'].indexOf(o.status) >= 0; }).length,
        projectsRetained: S.projects.filter(function (p) { return p.status === 'active'; }).length };
    },
    /* --- 部門授權 --- */
    setDeptMode: function (deptId, mode) {
      if (['view', 'adjust', 'intervene'].indexOf(mode) < 0) return { ok: false, msg: '模式須為 view/adjust/intervene' };
      S.deptMode[deptId] = mode; save(S); return { ok: true, deptId: deptId, mode: mode };
    },
    runDeptWeek: function (situation) {
      if (SITUATIONS.indexOf(situation) < 0) return { ok: false, msg: '未知情境' };
      var results = [], totalNet = 0;
      DEPTS.forEach(function (d) {
        var mode = S.deptMode[d.id] || 'view';
        var p = DEPT_PAYOFF[situation][mode];
        if (p.attention > S.attention) { mode = 'view'; p = DEPT_PAYOFF[situation].view; }
        S.attention -= p.attention;
        S.deptGrowth[d.id] = (S.deptGrowth[d.id] || 0) + p.growth;
        S.deptTrust[d.id] = (S.deptTrust[d.id] || 0) + (mode === 'view' && p.outcome >= 8 ? 1 : 0);
        var net = deptNet(situation, mode, S.deptTrust[d.id]);
        totalNet += net;
        results.push({ deptId: d.id, name: d.name, mode: mode, outcome: p.outcome,
          growth: p.growth, attention: p.attention, net: net,
          line: npcLine(d.id, S.deptTrust[d.id], situation),
          leadStatus: d.leadCanon ? 'CANON' : 'DRAFT' });
      });
      S.history.push({ kind: 'dept-week', situation: situation, date: todayFn(), totalNet: totalNet });
      save(S); return { ok: true, situation: situation, results: results, totalNet: totalNet, attentionLeft: S.attention };
    },
    /* --- 跨部門企劃 --- */
    startProject: function (type, memberIds, goal) {
      var tpl = PROJECT_TEMPLATES[type];
      if (!tpl) return { ok: false, msg: '未知企劃類型' };
      var p = { id: 'proj-' + hash(type + todayFn() + S.projects.length), type: type, name: tpl.name,
        goal: goal || '', memberIds: memberIds || MEMBER_IDS.slice(), status: 'active',
        stageIndex: 0, stages: tpl.stages.map(function (s) {
          return { id: s.id, name: s.name, depts: s.depts.slice(), done: false }; }),
        deptsUsed: [], createdWeek: S.week, history: [{ at: todayFn(), note: '企劃啟動' }] };
      S.projects.push(p); save(S); return { ok: true, project: p };
    },
    advanceProject: function (projectId, optionalDepts) {
      var p = S.projects.filter(function (x) { return x.id === projectId; })[0];
      if (!p || p.status !== 'active') return { ok: false, msg: '企劃不在進行中' };
      var stage = p.stages[p.stageIndex];
      /* 前置：前一階段未完成不可跳（stageIndex 依序保證）；部門就緒檢查 */
      var avgFatigue = p.memberIds.reduce(function (a, id) { return a + (S.fatigue[id] || 0); }, 0) / Math.max(1, p.memberIds.length);
      var deptAbility = stage.depts.reduce(function (a, d) { return a + (S.deptGrowth[d] || 0); }, 0);
      var quality = clamp(60 + deptAbility - Math.max(0, avgFatigue - 60) +
        ((optionalDepts || []).length ? 5 : 0), 0, 100); /* 選配部門加分但非必需 */
      stage.done = true; stage.quality = quality; stage.doneAt = todayFn();
      stage.depts.concat(optionalDepts || []).forEach(function (d) {
        if (p.deptsUsed.indexOf(d) < 0) p.deptsUsed.push(d);
        S.deptTrust[d] = (S.deptTrust[d] || 0) + 1;
      });
      p.history.push({ at: todayFn(), note: stage.name + '完成（品質 ' + quality + '）' });
      p.stageIndex++;
      var finished = p.stageIndex >= p.stages.length;
      if (finished) {
        p.status = 'completed';
        var avgQ = Math.round(p.stages.reduce(function (a, s) { return a + s.quality; }, 0) / p.stages.length);
        p.outcome = { quality: avgQ, fame: Math.round(avgQ / 2), fanGain: Math.round(avgQ / 4) };
        if (ledgerOnce('project:' + p.id, { kind: 'project', amount: p.outcome.fame, title: p.name })) {
          S.fame += p.outcome.fame; S.fans += p.outcome.fanGain;
          S.earnedRecords.push({ kind: 'project', title: p.name, date: todayFn() });
        }
        S.history.push({ kind: 'project-completed', title: p.name, date: todayFn(), quality: avgQ });
      }
      save(S); return { ok: true, project: p, stage: stage, finished: finished };
    },
    /* --- 產業階段 --- */
    industryGates: function () { return INDUSTRY_STAGES[S.industryStage]; },
    advanceIndustry: function () {
      if (S.industryStage >= INDUSTRY_STAGES.length - 1) return { ok: false, msg: '已是最後階段' };
      S.industryStage++; save(S);
      return { ok: true, stage: INDUSTRY_STAGES[S.industryStage],
        note: '已取得的作品/紀錄/粉絲里程碑不回收' };
    },
    /* --- 統一記憶 --- */
    ingestMemory: function (raw) {
      var e = normalizeMemory(raw);
      if (!e) return { ok: false, msg: '記憶條目不完整' };
      var dup = S.memories.some(function (m) { return m.id === e.id || m.dedupKey === e.dedupKey; });
      if (dup) return { ok: true, duplicate: true, msg: '已整合過，去重不重複入庫' };
      S.memories.push(e);
      if (S.memories.length > 2000) { /* 修剪只動非永久最舊 */
        var perm = S.memories.filter(function (m) { return memoryTier(m, todayFn()) === 'permanent'; });
        var rest = S.memories.filter(function (m) { return memoryTier(m, todayFn()) !== 'permanent'; })
          .slice(-(2000 - perm.length));
        S.memories = perm.concat(rest);
      }
      save(S); return { ok: true, entry: e, tier: memoryTier(e, todayFn()) };
    },
    extractForChat: function (query) {
      var out = extractMemory(S.memories, Object.assign({ today: todayFn(), usedIds: S.usedMemoryIds }, query || {}));
      S.usedMemoryIds = S.usedMemoryIds.concat(out.map(function (m) { return m.id; })).slice(-50);
      save(S); return out;
    },
    /* --- 關係 --- */
    relation: function (memberId, affinity) {
      var r = S.relations[memberId] || { stage: 0, earned: [] };
      var st = relationState(affinity, r.stage, r.earned);
      S.relations[memberId] = { stage: st.stage, earned: st.earnedQualifications };
      save(S); return st;
    },
    advanceRelation: function (memberId, affinity) {
      var st = this.relation(memberId, affinity);
      var adv = advanceRelationStage(st);
      if (adv.ok) { S.relations[memberId].stage = adv.stage; save(S); }
      return adv;
    },
    anniversary: function (memberId, startDate, celebrated) {
      return anniversaryInfo(startDate || (S.anniversaries[memberId] || {}).start,
        todayFn(), celebrated || (S.anniversaries[memberId] || {}).celebrated);
    },
    daily: function (ctx) {
      return dailyLinkage(Object.assign({ fatigue: S.fatigue, memories: S.memories, today: todayFn() }, ctx || {}));
    }
  };
}

var api = { KEY: KEY, MEMBERS: MEMBERS, DEPTS: DEPTS, SITUATIONS: SITUATIONS,
  DEPT_PAYOFF: DEPT_PAYOFF, PROJECT_TEMPLATES: PROJECT_TEMPLATES,
  INDUSTRY_STAGES: INDUSTRY_STAGES, OFFER_TIERS: OFFER_TIERS, TRANSITIONS: TRANSITIONS,
  RELATION_THRESHOLDS: RELATION_THRESHOLDS, RELATION_STAGES: RELATION_STAGES,
  evaluateOffer: evaluateOffer, deptNet: deptNet, npcLine: npcLine, promoteNpc: promoteNpc,
  normalizeMemory: normalizeMemory, memoryTier: memoryTier, extractMemory: extractMemory,
  authoritativeContext: authoritativeContext, relationState: relationState,
  advanceRelationStage: advanceRelationStage, anniversaryInfo: anniversaryInfo,
  dailyLinkage: dailyLinkage, defaults: defaults, sanitize: sanitize, createStore: createStore };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraAbcAline = api;
if (typeof document === 'undefined') return;

/* ---------- 瀏覽器層：注入入口，唯讀呈現 + 基本操作 ---------- */
var store = createStore(global.localStorage);
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
  return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var panel = null;
function render() {
  var S = store.state(), g = store.industryGates();
  var html = '<div style="background:#171031;color:#f2edff;border:1px solid #6b57c9;border-radius:16px;' +
    'width:min(860px,100%);max-height:calc(100dvh - 64px);overflow:auto;padding:16px;box-sizing:border-box">' +
    '<h2>經營整合</h2><p>產業階段：' + esc(g.name) + '｜聲望 ' + S.fame + '｜粉絲 ' + S.fans + '</p>' +
    '<h3>邀約</h3>' + (S.offers.length ? S.offers.map(function (o) {
      return '<p>' + esc(o.title) + '（' + esc(o.status) + '）報酬 ' + (o.reward || 0) + '</p>'; }).join('')
      : '<p>目前沒有邀約。接受邀約後依準備→進行→完成推進，完成才結算。</p>') +
    '<h3>八部門授權</h3>' + DEPTS.map(function (d) {
      return '<p>' + esc(d.name) + '・' + esc(d.lead) + '（' + (d.leadCanon ? 'CANON' : 'DRAFT') +
        '）模式 ' + esc(S.deptMode[d.id] || 'view') + ' 信任 ' + (S.deptTrust[d.id] || 0) + '</p>'; }).join('') +
    '<h3>跨部門企劃</h3>' + (S.projects.length ? S.projects.map(function (p) {
      return '<p>' + esc(p.name) + '（' + esc(p.status) + '，階段 ' + p.stageIndex + '/' + p.stages.length + '）</p>'; }).join('')
      : '<p>尚無企劃。專輯/回歸/品牌/演唱會/節慶/公關，只用需要的部門。</p>') +
    '<button id="abc-close" style="margin-top:10px;padding:8px 16px;border-radius:999px">關閉</button></div>';
  panel.innerHTML = html;
  panel.querySelector('#abc-close').onclick = function () { panel.style.display = 'none'; };
}
function openPanel() {
  if (!panel) {
    panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;inset:0;background:rgba(10,6,28,.72);z-index:99994;' +
      'display:flex;align-items:flex-start;justify-content:center;padding:44px 10px 10px;box-sizing:border-box';
    document.body.appendChild(panel);
  }
  panel.style.display = 'flex'; render();
}
function inject() {
  if (document.getElementById('abc-aline-entry')) return;
  var host = document.getElementById('ab3-tabs'); if (!host) return;
  var b = document.createElement('button');
  b.id = 'abc-aline-entry'; b.className = 'ab3-tab'; b.textContent = '經營整合';
  b.onclick = openPanel; host.appendChild(b);
}
var q = false;
new MutationObserver(function () {
  if (q) return; q = true; setTimeout(function () { q = false; inject(); }, 400);
}).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', inject);
setTimeout(inject, 1000);
api.open = openPanel; api.store = store;
})(typeof window !== 'undefined' ? window : globalThis);
