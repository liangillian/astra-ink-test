/* ASTRA:INK 經紀經營深化（任務B施工線1 2026-12-21，測試服本機，未部署、未標驗收）
   在既有 astra-management.js（邀約週刷新/預算封存）之上 additive 深化：
   邀約評估（報酬/時間/疲勞/曝光/粉絲適性/事業影響）→ 決策（標準/協商/
   護休息/推曝光/跨週保留）→ 長期合約（不因週刷新消失）→ 部門流程串聯
   （藝人經紀→法務→財務行政→執行部門，唯讀 deptops 信任）→ 推進工作/
   休息恢復 → 完成結算（帳本冪等）→ 履歷/作品/品牌/年度彙總。
   邊界：不動正式服、不重置、不刪檔；不碰星墨/抽卡經濟/B-lite 好感/
   主線戀愛；不改寫 astra-management-v1（唯讀其 dims/abilities/career
   做階段門檻）；數值全為候選可配置、待模擬，非最終平衡。
   伺服器時間權威與帳本冪等為介面預留：setServerTimeProvider /
   setLedgerAdapter 注入後以伺服器時間為準、帳本以 idempotencyKey 去重；
   未注入時用台北時間並如實標 timeSource='client-fallback'。 */
(function (global) {
'use strict';
var KEY = 'astra-management-deep-v1';
var MGMT_KEY = 'astra-management-v1';
var DEPT_KEY = 'astra-deptops-v1';
var MAIN_SAVE_KEY = 'astra-ink-share-save-v1';

var MEMBERS = [
  { id: 'lujin', name: '陸燼' }, { id: 'baiyuche', name: '白予澈' },
  { id: 'xiayaoan', name: '夏曜安' }, { id: 'shenluheng', name: '沈律衡' }
];
var NAME2ID = { '陸燼': 'lujin', '白予澈': 'baiyuche', '夏曜安': 'xiayaoan', '沈律衡': 'shenluheng' };

var CONFIG = {
  candidate: true, pendingSimulation: true,
  /* 階段層級：知名/能力/成果綜合分門檻（候選，待模擬校準） */
  tiers: [
    { tier: 1, name: '新人企劃', need: 0 },
    { tier: 2, name: '成長經紀', need: 30 },
    { tier: 3, name: '品牌經紀', need: 80 },
    { tier: 4, name: '大型企劃', need: 150 },
    { tier: 5, name: '年度代表作', need: 240 }
  ],
  fatigueCap: 100, fatigueWarn: 70, fatigueBlock: 90,
  restRecover: 25, weeklyRecover: 15,
  willingnessBase: 60,
  approaches: {
    standard: { name: '標準接下', reward: 1, exposure: 1, fatigue: 1, fan: 1, willingness: 0, extraSteps: [] },
    negotiate: { name: '協商條件', reward: 1.3, exposure: 1, fatigue: 0.9, fan: 1, willingness: 5, extraSteps: ['legal'] },
    'protect-rest': { name: '護休息排程', reward: 0.9, exposure: 0.8, fatigue: 0.55, fan: 1.1, willingness: 12, extraSteps: [] },
    'push-exposure': { name: '推曝光', reward: 1.1, exposure: 1.6, fatigue: 1.35, fan: 0.85, willingness: -8, extraSteps: ['marketing'] }
  },
  ledgerCap: 300, historyCap: 200, archiveCap: 200
};

/* 邀約深化檔案：與 astra-management OFFERS 同 id 對齊（唯讀串聯）；
   reward=公司報酬點（非星墨）、slots=工作單位、fatigue=每位參與者疲勞、
   exposure/fanFit/aptitude/career 為評估維度、tier=解鎖層級、
   depts=執行部門流程、pref=成員意願偏好（性格向，非好感）。 */
var PROFILES = {
  'mag-xia':      { reward: 18, slots: 1, fatigue: 14, exposure: 16, fanFit: 72, tier: 1, depts: ['styling', 'marketing'], aptitude: { xiayaoan: 88 }, pref: { xiayaoan: 14 }, career: { '大眾知名度': 3, '商業影響力': 2 } },
  'night-lu-bai': { reward: 16, slots: 1, fatigue: 24, exposure: 14, fanFit: 84, tier: 1, depts: ['music', 'stage'], aptitude: { lujin: 92, baiyuche: 90 }, pref: { lujin: 10, baiyuche: 4 }, career: { '音樂創作': 4, '大眾知名度': 3 } },
  'variety-all':  { reward: 30, slots: 2, fatigue: 28, exposure: 26, fanFit: 78, tier: 2, depts: ['marketing', 'stage'], aptitude: { lujin: 74, baiyuche: 70, xiayaoan: 90, shenluheng: 68 }, pref: { lujin: 2, baiyuche: -4, xiayaoan: 16, shenluheng: -2 }, career: { '大眾知名度': 5, '粉絲連結': 4 } },
  'radio-bai':    { reward: 10, slots: 1, fatigue: 9, exposure: 9, fanFit: 86, tier: 1, depts: ['music', 'marketing'], aptitude: { baiyuche: 94 }, pref: { baiyuche: 12 }, career: { '音樂創作': 3, '大眾知名度': 2 } },
  'dance-xia-shen': { reward: 15, slots: 1, fatigue: 18, exposure: 18, fanFit: 88, tier: 1, depts: ['training', 'marketing'], aptitude: { xiayaoan: 95, shenluheng: 76 }, pref: { xiayaoan: 15, shenluheng: 0 }, career: { '舞台表演': 4, '粉絲連結': 3 } },
  'brand-shen':   { reward: 26, slots: 1, fatigue: 12, exposure: 15, fanFit: 70, tier: 2, depts: ['styling', 'legal'], aptitude: { shenluheng: 93 }, pref: { shenluheng: 6 }, career: { '商業影響力': 4, '大眾知名度': 2 } },
  'live-lu':      { reward: 20, slots: 1, fatigue: 22, exposure: 13, fanFit: 92, tier: 1, depts: ['music', 'stage'], aptitude: { lujin: 96 }, pref: { lujin: 16 }, career: { '音樂創作': 4, '粉絲連結': 3 } },
  'photo-all':    { reward: 22, slots: 2, fatigue: 17, exposure: 18, fanFit: 82, tier: 1, depts: ['styling', 'marketing'], aptitude: { lujin: 78, baiyuche: 84, xiayaoan: 88, shenluheng: 82 }, pref: { lujin: 4, baiyuche: 2, xiayaoan: 12, shenluheng: 2 }, career: { '大眾知名度': 3, '粉絲連結': 3 } },
  'school-all':   { reward: 12, slots: 1, fatigue: 13, exposure: 10, fanFit: 90, tier: 1, depts: ['agency', 'music'], aptitude: { lujin: 80, baiyuche: 88, xiayaoan: 86, shenluheng: 78 }, pref: { lujin: 6, baiyuche: 10, xiayaoan: 12, shenluheng: 4 }, career: { '粉絲連結': 4, '音樂創作': 2 } },
  'ost-lu-bai':   { reward: 42, slots: 4, fatigue: 30, exposure: 22, fanFit: 89, tier: 3, depts: ['music', 'legal'], aptitude: { lujin: 93, baiyuche: 95 }, pref: { lujin: 8, baiyuche: 10 }, career: { '音樂創作': 5, '商業影響力': 3 } },
  'charity-xia':  { reward: 6, slots: 1, fatigue: 11, exposure: 9, fanFit: 94, tier: 1, depts: ['agency', 'marketing'], aptitude: { xiayaoan: 90 }, pref: { xiayaoan: 16 }, career: { '粉絲連結': 3, '大眾知名度': 2 } },
  'rest':         { reward: 0, slots: 1, fatigue: -25, exposure: 0, fanFit: 100, tier: 1, depts: ['agency'], aptitude: {}, pref: {}, career: { '粉絲連結': 1 } }
};
/* 無 management 模組時的備援邀約目錄（同 id/名稱，保證獨立可玩） */
var FALLBACK_OFFERS = [
  ['mag-xia', '時尚雜誌封面', '星瀾時尚雜誌', ['夏曜安']], ['night-lu-bai', '深夜音樂節目', '澄曜音樂頻道', ['陸燼', '白予澈']],
  ['variety-all', '熱門團體綜藝', '星瀾綜藝台', ['ASTRA:INK 全員']], ['radio-bai', '電台音樂專訪', '澄曜電台', ['白予澈']],
  ['dance-xia-shen', '舞蹈挑戰合作影片', '星瀾影音平台', ['夏曜安', '沈律衡']], ['brand-shen', '腕錶品牌形象拍攝', '星瀾腕錶品牌', ['沈律衡']],
  ['live-lu', 'Live House 特別演出', '澄曜 Live House', ['陸燼']], ['photo-all', '團體寫真拍攝', '星瀾攝影工作室', ['ASTRA:INK 全員']],
  ['school-all', '校園音樂分享會', '澄曜藝術學校', ['ASTRA:INK 全員']], ['ost-lu-bai', '影視主題曲合作', '星瀾影視製作', ['陸燼', '白予澈']],
  ['charity-xia', '公益市集舞台', '澄曜公益市集', ['夏曜安']], ['rest', '保留休假', '—', ['ASTRA:INK 全員']]
].map(function (x) { return { id: x[0], name: x[1], partner: x[2], members: x[3] }; });

var DEPT_NAMES = { agency: '藝人經紀', music: '音樂製作', marketing: '行銷企劃', stage: '演出製作',
  training: '藝人培訓', styling: '造型設計', finance: '財務行政', legal: '法務' };

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : (d || 0); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function clone(v) { return JSON.parse(JSON.stringify(v)); }
function deepMerge(base, over) {
  var out = clone(base);
  if (!isObj(over)) return out;
  Object.keys(over).forEach(function (k) {
    if (isObj(out[k]) && isObj(over[k])) out[k] = deepMerge(out[k], over[k]);
    else out[k] = over[k];
  });
  return out;
}
function memberIdsOf(offer) {
  var names = (offer && offer.members) || [];
  if (names.some(function (n) { return /全員/.test(n); }))
    return MEMBERS.map(function (m) { return m.id; });
  return names.map(function (n) { return NAME2ID[n]; }).filter(Boolean);
}
function taipeiDate(ms) { return new Date(ms + 288e5).toISOString().slice(0, 10); }
function weekKeyOf(dateStr) {
  var d = new Date(String(dateStr) + 'T00:00:00Z');
  if (isNaN(d)) return weekKeyOf(taipeiDate(Date.now()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
function playerKeyFor(name) {
  name = String(name || '').trim();
  if (!name) return 'guest';
  var h = 0;
  for (var i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  return 'p' + (h >>> 0).toString(36) + '-' + encodeURIComponent(name).slice(0, 24);
}
function defaults() {
  var d = { v: 1, owner: '', byOwner: {}, week: '', contracts: [], holds: {},
    fatigue: {}, willingness: {}, metrics: { exposure: 0, fanBond: 0, reputation: 50, revenue: 0 },
    careerPts: {}, ledger: [], ledgerKeys: {}, portfolio: [], brands: {},
    restLog: {}, archive: [], seq: 0, completed: 0, cancelled: 0 };
  MEMBERS.forEach(function (m) { d.fatigue[m.id] = 0; d.willingness[m.id] = CONFIG.willingnessBase; d.careerPts[m.id] = 0; });
  return d;
}
function sanitize(raw) {
  var d = defaults();
  if (!isObj(raw)) return d;
  ['owner', 'week'].forEach(function (k) { if (typeof raw[k] === 'string') d[k] = raw[k]; });
  ['contracts', 'ledger', 'portfolio', 'archive'].forEach(function (k) { if (Array.isArray(raw[k])) d[k] = raw[k]; });
  ['byOwner', 'holds', 'ledgerKeys', 'brands', 'restLog'].forEach(function (k) { if (isObj(raw[k])) d[k] = raw[k]; });
  ['fatigue', 'willingness', 'careerPts'].forEach(function (k) {
    if (isObj(raw[k])) MEMBERS.forEach(function (m) { d[k][m.id] = num(raw[k][m.id], d[k][m.id]); });
  });
  if (isObj(raw.metrics)) Object.keys(d.metrics).forEach(function (k) { d.metrics[k] = num(raw.metrics[k], d.metrics[k]); });
  ['seq', 'completed', 'cancelled'].forEach(function (k) { d[k] = Math.max(0, num(raw[k]) | 0); });
  d.contracts = d.contracts.filter(isObj);
  d.portfolio = d.portfolio.filter(isObj);
  return d;
}

function createStore(storage, opts) {
  opts = opts || {};
  var cfg = deepMerge(CONFIG, opts.config);
  var serverTimeProvider = opts.serverTimeProvider || null;
  var ledgerAdapter = opts.ledgerAdapter || null;
  var S = sanitize(readJSON(storage, KEY));

  function readJSON(st, key) {
    try { var v = JSON.parse(st.getItem(key) || 'null'); return isObj(v) ? v : null; }
    catch (e) { return null; }
  }
  function save() { try { storage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function currentOwner() {
    if (global.AstraOwnerIsolation && global.AstraOwnerIsolation.currentOwner) {
      try { return global.AstraOwnerIsolation.currentOwner(storage); } catch (e) {}
    }
    var main = readJSON(storage, MAIN_SAVE_KEY);
    return playerKeyFor(main && (main.playerName || main.name));
  }
  function ensureOwner() {
    var owner = currentOwner();
    if (!S.owner) { S.owner = owner; save(); return; }
    if (S.owner === owner) return;
    var snap = sanitize(S); delete snap.byOwner;
    S.byOwner[S.owner] = snap;
    var restored = S.byOwner[owner] ? sanitize(S.byOwner[owner]) : defaults();
    restored.byOwner = S.byOwner; restored.owner = owner;
    S = restored; save();
  }
  /* 伺服器時間權威：有 provider 且回傳有效毫秒 → 以伺服器為準，
     忽略呼叫端傳入日期；否則台北時間 fallback 並如實標示。 */
  function resolveNow(dateStr) {
    if (serverTimeProvider) {
      try {
        var ms = serverTimeProvider();
        if (typeof ms === 'number' && isFinite(ms) && ms > 0)
          return { ms: ms, date: taipeiDate(ms), source: 'server', skewMs: ms - Date.now() };
      } catch (e) {}
    }
    var date = (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr))
      ? dateStr : taipeiDate(Date.now());
    return { ms: Date.parse(date + 'T12:00:00+08:00'), date: date, source: 'client-fallback', skewMs: null };
  }
  function offersCatalog() {
    if (global.AstraManagement && global.AstraManagement.logic &&
        Array.isArray(global.AstraManagement.logic.offers))
      return global.AstraManagement.logic.offers;
    return FALLBACK_OFFERS;
  }
  function offerById(id) {
    return offersCatalog().filter(function (o) { return o.id === id; })[0] || null;
  }
  function currentOffers(dateStr) {
    var now = resolveNow(dateStr);
    if (global.AstraManagement && global.AstraManagement.logic &&
        global.AstraManagement.logic.currentOffers && now.source !== 'server') {
      try { return global.AstraManagement.logic.currentOffers(now.date); } catch (e) {}
    }
    /* 備援輪替：與 management 相同確定性位移（3 工作 + 休假常駐） */
    var pool = FALLBACK_OFFERS.filter(function (o) { return o.id !== 'rest'; });
    var wk = weekKeyOf(now.date);
    var weekNo = Math.floor(Date.parse(wk + 'T00:00:00Z') / 604800000);
    var start = ((weekNo * 3) % pool.length + pool.length) % pool.length;
    var out = [pool[start], pool[(start + 1) % pool.length], pool[(start + 2) % pool.length]];
    out.push(FALLBACK_OFFERS.filter(function (o) { return o.id === 'rest'; })[0]);
    /* 已跨週保留的邀約永遠併入清單，不因刷新消失 */
    Object.keys(S.holds).forEach(function (id) {
      if (!out.some(function (o) { return o.id === id; })) {
        var o = offerById(id); if (o) out.push(o);
      }
    });
    return out;
  }
  /* 階段分：唯讀 management dims/abilities/career + 本模組成果/曝光 */
  function stageScore() {
    var mg = readJSON(storage, MGMT_KEY) || {};
    var dims = isObj(mg.dims) ? mg.dims : {}, ab = isObj(mg.abilities) ? mg.abilities : {};
    var sum = function (o) { return Object.keys(o).reduce(function (a, k) { return a + num(o[k]); }, 0); };
    return Math.round(sum(dims) * 2 + sum(ab) * 3 + num(mg.career) * 10 +
      S.completed * 8 + S.metrics.exposure * 0.5 + S.metrics.fanBond * 0.3);
  }
  function stage() {
    var score = stageScore(), cur = cfg.tiers[0], next = null;
    cfg.tiers.forEach(function (t, i) {
      if (score >= t.need) { cur = t; next = cfg.tiers[i + 1] || null; }
    });
    return { score: score, tier: cur.tier, name: cur.name,
      next: next ? { tier: next.tier, name: next.name, need: next.need, remain: next.need - score } : null };
  }
  function deptTrust(deptId) {
    var d = readJSON(storage, DEPT_KEY);
    return (d && isObj(d.trust)) ? num(d.trust[deptId]) : 0;
  }
  function activeContracts() {
    return S.contracts.filter(function (c) { return c.status === 'active'; });
  }
  /* 行程衝突：同成員在同一 slot（日期+時段）已有進行中合約；
     團體邀約展開四人，個人邀約只佔該成員（其餘人可平行接個人工作）。 */
  function conflictsFor(memberIds, slot, exceptId) {
    var hits = [];
    activeContracts().forEach(function (c) {
      if (c.id === exceptId || c.slot !== slot) return;
      var overlap = c.memberIds.filter(function (m) { return memberIds.indexOf(m) >= 0; });
      if (overlap.length) hits.push({ contractId: c.id, title: c.title, members: overlap, slot: c.slot });
    });
    return hits;
  }
  function evaluate(offerId, o) {
    o = o || {};
    var offer = offerById(offerId), p = PROFILES[offerId];
    if (!offer || !p) return { ok: false, msg: '找不到這份邀約。' };
    var now = resolveNow(o.date);
    var slot = o.slot || (now.date + ' 白天');
    var approach = cfg.approaches[o.approach] ? o.approach : 'standard';
    var ap = cfg.approaches[approach];
    var mids = memberIdsOf(offer);
    var st = stage();
    var locked = p.tier > st.tier;
    var members = mids.map(function (id) {
      var apt = num(p.aptitude[id], 70);
      var will = clamp(num(S.willingness[id], cfg.willingnessBase) + num(p.pref[id]) +
        ap.willingness - Math.max(0, S.fatigue[id] - cfg.fatigueWarn) * 0.5, 0, 100);
      return { id: id, name: (MEMBERS.filter(function (m) { return m.id === id; })[0] || {}).name || id,
        aptitude: apt, willingness: Math.round(will), fatigue: Math.round(S.fatigue[id]),
        fatigueAfter: clamp(Math.round(S.fatigue[id] + p.fatigue * ap.fatigue), 0, cfg.fatigueCap) };
    });
    var conflicts = conflictsFor(mids, slot);
    var tired = members.filter(function (m) { return m.fatigueAfter >= cfg.fatigueBlock; });
    var reward = Math.round(p.reward * ap.reward);
    var exposure = Math.round(p.exposure * ap.exposure);
    var fan = Math.round(p.fanFit * ap.fan);
    var avgApt = members.length ? members.reduce(function (a, m) { return a + m.aptitude; }, 0) / members.length : 70;
    var avgWill = members.length ? members.reduce(function (a, m) { return a + m.willingness; }, 0) / members.length : 60;
    /* 綜合分：報酬/曝光/適性/粉絲/意願加權，疲勞與衝突扣分（可配置待模擬） */
    var score = Math.round(reward * 1.2 + exposure * 1.1 + avgApt * 0.35 + fan * 0.3 +
      avgWill * 0.25 - Math.max(0, p.fatigue) * ap.fatigue * 0.8 - conflicts.length * 25);
    var verdict = locked ? '階段未解鎖'
      : conflicts.length ? '行程衝突，先改時段或協商'
      : tired.length ? '疲勞過高，建議護休息或先休假'
      : score >= 95 ? '很值得接' : score >= 70 ? '可以接，留意負荷' : '收益普通，可保留討論';
    return { ok: true, offerId: offerId, title: offer.name, partner: offer.partner,
      memberIds: mids, members: members, slot: slot, approach: approach,
      approachName: ap.name, reward: reward, slots: p.slots, exposure: exposure,
      fanFit: fan, fatiguePerMember: Math.round(p.fatigue * ap.fatigue),
      career: clone(p.career), tierNeed: p.tier, locked: locked,
      lockReason: locked ? '需要階段「' + (cfg.tiers[p.tier - 1] || {}).name + '」（目前 ' + st.name + '，還差 ' +
        Math.max(0, (cfg.tiers[p.tier - 1] || {}).need - st.score) + ' 分）' : '',
      conflicts: conflicts, tiredMembers: tired.map(function (m) { return m.name; }),
      score: score, verdict: verdict, held: !!S.holds[offerId],
      timeSource: now.source, date: now.date };
  }

  /* 帳本：冪等 append。同 idempotencyKey 重送回既有條目、不重複入帳；
     有 ledgerAdapter 時同步送出（介面預留，失敗不回滾本機、不重試刷帳）。 */
  function appendLedger(entry) {
    var key = entry.idempotencyKey;
    if (key && S.ledgerKeys[key]) {
      var prev = S.ledger.filter(function (e) { return e.idempotencyKey === key; })[0];
      return { ok: true, duplicate: true, entry: prev || null };
    }
    entry.seq = ++S.seq;
    S.ledger.push(entry);
    if (S.ledger.length > cfg.ledgerCap) S.ledger = S.ledger.slice(-cfg.ledgerCap);
    if (key) S.ledgerKeys[key] = entry.seq;
    if (ledgerAdapter && ledgerAdapter.append) {
      try { ledgerAdapter.append(clone(entry)); } catch (e) {}
    }
    return { ok: true, duplicate: false, entry: entry };
  }
  /* 週刷新：只更新週鍵 + 部分疲勞恢復；進行中合約、跨週保留、履歷、
     帳本一律保留（長期合約不因刷新消失）。同週重入冪等。 */
  function ensureWeek(dateStr) {
    ensureOwner();
    var now = resolveNow(dateStr);
    var wk = weekKeyOf(now.date);
    if (S.week === wk) return { refreshed: false, week: wk, timeSource: now.source };
    var first = !S.week;
    S.week = wk;
    if (!first) {
      MEMBERS.forEach(function (m) {
        S.fatigue[m.id] = clamp(S.fatigue[m.id] - cfg.weeklyRecover, 0, cfg.fatigueCap);
      });
      S.archive.push(now.date + ' 新的一週：進行中合約 ' + activeContracts().length +
        ' 件、保留邀約 ' + Object.keys(S.holds).length + ' 份都還在，疲勞稍有恢復。');
      if (S.archive.length > cfg.archiveCap) S.archive = S.archive.slice(-cfg.archiveCap);
    }
    save();
    return { refreshed: !first, adopted: first, week: wk, timeSource: now.source,
      activeContracts: activeContracts().length, holds: Object.keys(S.holds).length };
  }
  function pipelineFor(p, approach) {
    var ap = cfg.approaches[approach] || cfg.approaches.standard;
    var steps = ['agency'].concat(ap.extraSteps || [], p.depts, ['finance']);
    var seen = {}, out = [];
    steps.forEach(function (d) {
      if (seen[d]) return; seen[d] = true;
      out.push({ deptId: d, deptName: DEPT_NAMES[d] || d, done: false, doneAt: '' });
    });
    return out;
  }
  function holdOffer(offerId, o) {
    ensureOwner(); o = o || {};
    var offer = offerById(offerId);
    if (!offer) return { ok: false, msg: '找不到這份邀約。' };
    var now = resolveNow(o.date);
    if (S.holds[offerId])
      return { ok: true, duplicate: true, msg: '「' + offer.name + '」已經保留著，跨週也不會消失。' };
    S.holds[offerId] = { since: now.date, week: weekKeyOf(now.date), note: String(o.note || '') };
    save();
    return { ok: true, msg: '已保留「' + offer.name + '」跨週討論，週刷新不會把它刷掉。' };
  }
  function releaseHold(offerId) {
    ensureOwner();
    if (!S.holds[offerId]) return { ok: false, msg: '這份邀約目前沒有保留。' };
    delete S.holds[offerId]; save();
    return { ok: true, msg: '已放下保留，之後有新的邀約再一起評估。' };
  }
  function acceptContract(offerId, o) {
    ensureOwner(); o = o || {};
    ensureWeek(o.date);
    var ev = evaluate(offerId, o);
    if (!ev.ok) return ev;
    var now = resolveNow(o.date);
    var idem = o.idempotencyKey || ('accept:' + offerId + ':' + ev.slot + ':' + ev.approach);
    var existing = S.contracts.filter(function (c) { return c.idempotencyKey === idem; })[0];
    if (existing)
      return { ok: true, duplicate: true, contract: existing,
        msg: '「' + existing.title + '」已經接下了，不會重複建立合約。' };
    if (ev.locked)
      return { ok: false, locked: true, msg: '「' + ev.title + '」' + ev.lockReason + '。先累積成果，之後再接。' };
    if (ev.conflicts.length && !o.force)
      return { ok: false, conflict: true, conflicts: ev.conflicts,
        msg: '行程衝突：' + ev.conflicts.map(function (c) { return c.title; }).join('、') +
          ' 同時段已有安排。換個時段，或用協商把時間排開。' };
    if (ev.tiredMembers.length && ev.approach !== 'protect-rest' && !o.force)
      return { ok: false, tired: true,
        msg: ev.tiredMembers.join('、') + ' 疲勞已經很高了。先休假，或改用「護休息排程」再接。' };
    var p = PROFILES[offerId];
    var contract = {
      id: 'ct-' + (++S.seq) + '-' + offerId, offerId: offerId, title: ev.title,
      partner: ev.partner, memberIds: ev.memberIds, slot: ev.slot, approach: ev.approach,
      reward: ev.reward, exposure: ev.exposure, fanFit: ev.fanFit,
      fatiguePerMember: ev.fatiguePerMember, career: ev.career, tier: p.tier,
      slotsTotal: p.slots, slotsDone: 0, status: 'active',
      pipeline: pipelineFor(p, ev.approach), createdAt: now.date,
      createdWeek: weekKeyOf(now.date), timeSource: now.source,
      idempotencyKey: idem, evalScore: ev.score,
      willingnessAtAccept: ev.members.map(function (m) { return m.willingness; })
    };
    S.contracts.push(contract);
    if (S.holds[offerId]) delete S.holds[offerId];
    ev.memberIds.forEach(function (id, i) {
      S.willingness[id] = clamp(S.willingness[id] +
        ((contract.willingnessAtAccept[i] - S.willingness[id]) * 0.3), 0, 100);
    });
    appendLedger({ kind: 'contract-accept', contractId: contract.id, amount: 0,
      at: now.date, timeSource: now.source, idempotencyKey: idem + ':ledger',
      note: '接下「' + ev.title + '」（' + ev.approachName + '），預計報酬 ' + ev.reward });
    S.archive.push(now.date + ' 接下合約：' + ev.title + '（' + ev.slot + '）');
    save();
    return { ok: true, contract: contract, evaluation: ev,
      msg: '已接下「' + ev.title + '」。部門流程：' +
        contract.pipeline.map(function (s) { return s.deptName; }).join(' → ') +
        '。這是長期合約，跨週刷新不會消失。' };
  }
  function contractById(id) {
    return S.contracts.filter(function (c) { return c.id === id; })[0] || null;
  }
  /* 部門流程串聯：只能依序推進；部門信任（deptops 唯讀）達門檻時
     該步附帶默契加成紀錄，讓部門協作真的影響經營流程。 */
  function advanceDept(contractId, o) {
    ensureOwner(); o = o || {};
    var c = contractById(contractId);
    if (!c || c.status !== 'active') return { ok: false, msg: '找不到進行中的合約。' };
    var step = c.pipeline.filter(function (s) { return !s.done; })[0];
    if (!step) return { ok: true, done: true, msg: '「' + c.title + '」部門流程都走完了，可以推進工作。' };
    var now = resolveNow(o.date);
    step.done = true; step.doneAt = now.date;
    step.trust = deptTrust(step.deptId);
    var bonus = step.trust >= 6 ? '（' + step.deptName + '跟妳已經很有默契，流程順很多）' : '';
    save();
    var left = c.pipeline.filter(function (s) { return !s.done; }).length;
    return { ok: true, step: step, remaining: left,
      msg: step.deptName + ' 已確認「' + c.title + '」' + bonus +
        (left ? '，下一步交給 ' + c.pipeline.filter(function (s) { return !s.done; })[0].deptName + '。'
              : '，部門流程全部完成。') };
  }
  function workContract(contractId, o) {
    ensureOwner(); o = o || {};
    var c = contractById(contractId);
    if (!c || c.status !== 'active') return { ok: false, msg: '找不到進行中的合約。' };
    if (c.pipeline.some(function (s) { return !s.done; }))
      return { ok: false, msg: '先把部門流程走完（' +
        c.pipeline.filter(function (s) { return !s.done; }).map(function (s) { return s.deptName; }).join('、') +
        '），再開始執行，免得做到一半被退回。' };
    if (c.slotsDone >= c.slotsTotal)
      return { ok: true, done: true, msg: '「' + c.title + '」工作都做完了，可以結算完成。' };
    var now = resolveNow(o.date);
    var idem = o.idempotencyKey || ('work:' + c.id + ':' + (c.slotsDone + 1));
    var led = appendLedger({ kind: 'contract-work', contractId: c.id, amount: 0,
      at: now.date, timeSource: now.source, idempotencyKey: idem,
      note: '推進「' + c.title + '」第 ' + (c.slotsDone + 1) + '/' + c.slotsTotal + ' 段' });
    if (led.duplicate) return { ok: true, duplicate: true, msg: '這一段已經推進過了，不重複計算疲勞。' };
    c.slotsDone += 1;
    var per = c.slotsTotal > 0 ? c.fatiguePerMember / c.slotsTotal : 0;
    c.memberIds.forEach(function (id) {
      S.fatigue[id] = clamp(S.fatigue[id] + per, 0, cfg.fatigueCap);
    });
    save();
    return { ok: true, slotsDone: c.slotsDone, slotsTotal: c.slotsTotal,
      msg: '「' + c.title + '」推進到 ' + c.slotsDone + '/' + c.slotsTotal + ' 段。' +
        (c.slotsDone >= c.slotsTotal ? '可以結算完成了。' : '記得看大家的疲勞，必要時先休息。') };
  }
  function restMember(memberId, o) {
    ensureOwner(); o = o || {};
    var now = resolveNow(o.date);
    var ids = memberId === 'all' ? MEMBERS.map(function (m) { return m.id; }) : [memberId];
    var done = [], skipped = [];
    ids.forEach(function (id) {
      if (!S.fatigue.hasOwnProperty(id)) return;
      var key = id + ':' + now.date;
      if (S.restLog[key]) { skipped.push(id); return; }
      S.restLog[key] = true;
      S.fatigue[id] = clamp(S.fatigue[id] - cfg.restRecover, 0, cfg.fatigueCap);
      S.willingness[id] = clamp(S.willingness[id] + 6, 0, 100);
      done.push(id);
    });
    if (done.length) save();
    var names = function (arr) {
      return arr.map(function (id) {
        return (MEMBERS.filter(function (m) { return m.id === id; })[0] || {}).name || id;
      }).join('、');
    };
    return { ok: done.length > 0, rested: done, skipped: skipped,
      msg: done.length ? names(done) + ' 今天好好休息了，疲勞下降、意願回升。'
        : names(skipped) + ' 今天已經休息過了，明天再安排。' };
  }
  function gradeOf(c) {
    var avgWill = c.willingnessAtAccept.length
      ? c.willingnessAtAccept.reduce(function (a, b) { return a + b; }, 0) / c.willingnessAtAccept.length : 60;
    var score = c.evalScore * 0.6 + avgWill * 0.4;
    return score >= 105 ? 'S' : score >= 85 ? 'A' : score >= 65 ? 'B' : 'C';
  }
  function completeContract(contractId, o) {
    ensureOwner(); o = o || {};
    var c = contractById(contractId);
    if (!c) return { ok: false, msg: '找不到這份合約。' };
    if (c.status === 'completed')
      return { ok: true, duplicate: true, msg: '「' + c.title + '」已經結算過了，報酬不會重複入帳。' };
    if (c.status !== 'active') return { ok: false, msg: '這份合約目前不在進行中。' };
    if (c.slotsDone < c.slotsTotal)
      return { ok: false, msg: '「' + c.title + '」還沒做完（' + c.slotsDone + '/' + c.slotsTotal + '），先推進工作再結算。' };
    var now = resolveNow(o.date);
    var idem = o.idempotencyKey || ('complete:' + c.id);
    var led = appendLedger({ kind: 'contract-reward', contractId: c.id, amount: c.reward,
      at: now.date, timeSource: now.source, idempotencyKey: idem,
      note: '完成「' + c.title + '」報酬入帳（公司報酬點，非星墨）' });
    if (led.duplicate && c.status !== 'completed') {
      /* 帳本已有此鍵但合約未標完成：視為已入帳，只補標狀態不重複給報酬 */
    } else if (!led.duplicate) {
      S.metrics.revenue += c.reward;
    }
    c.status = 'completed'; c.completedAt = now.date; c.grade = gradeOf(c);
    S.completed += 1;
    S.metrics.exposure += c.exposure;
    S.metrics.fanBond += Math.round(c.fanFit / 10);
    S.metrics.reputation = clamp(S.metrics.reputation + (c.grade === 'S' || c.grade === 'A' ? 2 : 1), 0, 100);
    c.memberIds.forEach(function (id) {
      S.careerPts[id] += Object.keys(c.career).reduce(function (a, k) { return a + num(c.career[k]); }, 0);
      S.willingness[id] = clamp(S.willingness[id] + 3, 0, 100);
    });
    var year = now.date.slice(0, 4);
    S.portfolio.push({ contractId: c.id, title: c.title, partner: c.partner,
      memberIds: c.memberIds.slice(), year: year, at: now.date, grade: c.grade,
      reward: c.reward, exposure: c.exposure, fanFit: c.fanFit, career: clone(c.career) });
    if (S.portfolio.length > cfg.historyCap) S.portfolio = S.portfolio.slice(-cfg.historyCap);
    if (c.partner && c.partner !== '—') {
      var b = S.brands[c.partner] || { count: 0, lastAt: '', level: 0 };
      b.count += 1; b.lastAt = now.date;
      b.level = b.count >= 5 ? 3 : b.count >= 3 ? 2 : b.count >= 1 ? 1 : 0;
      S.brands[c.partner] = b;
    }
    S.archive.push(now.date + ' 完成合約：' + c.title + '（評級 ' + c.grade + '，報酬 ' + c.reward + '）');
    save();
    return { ok: true, contract: c, grade: c.grade, duplicateLedger: !!led.duplicate,
      msg: '「' + c.title + '」完成了，評級 ' + c.grade + '。報酬 ' + c.reward +
        ' 已入帳，曝光 +' + c.exposure + '，作品已記入履歷與 ' + year + ' 年度紀事。' };
  }
  function cancelContract(contractId, o) {
    ensureOwner(); o = o || {};
    var c = contractById(contractId);
    if (!c || c.status !== 'active') return { ok: false, msg: '找不到進行中的合約。' };
    var now = resolveNow(o.date);
    c.status = 'cancelled'; c.cancelledAt = now.date;
    S.cancelled += 1;
    S.metrics.reputation = clamp(S.metrics.reputation - (c.slotsDone > 0 ? 2 : 1), 0, 100);
    appendLedger({ kind: 'contract-cancel', contractId: c.id, amount: 0, at: now.date,
      timeSource: now.source, idempotencyKey: 'cancel:' + c.id,
      note: '取消「' + c.title + '」，已保留紀錄不刪除' });
    S.archive.push(now.date + ' 取消合約：' + c.title + '（紀錄保留）');
    save();
    return { ok: true, msg: '已取消「' + c.title + '」，紀錄保留在合約歷史裡，不會消失。' };
  }
  function schedule() {
    return activeContracts().map(function (c) {
      return { contractId: c.id, title: c.title, slot: c.slot, memberIds: c.memberIds,
        group: c.memberIds.length >= 4, slotsDone: c.slotsDone, slotsTotal: c.slotsTotal,
        pipelineLeft: c.pipeline.filter(function (s) { return !s.done; })
          .map(function (s) { return s.deptName; }) };
    }).sort(function (a, b) { return a.slot < b.slot ? -1 : 1; });
  }
  function memberStatus() {
    return MEMBERS.map(function (m) {
      return { id: m.id, name: m.name, fatigue: Math.round(S.fatigue[m.id]),
        willingness: Math.round(S.willingness[m.id]), careerPts: S.careerPts[m.id],
        needRest: S.fatigue[m.id] >= cfg.fatigueWarn,
        activeWorks: activeContracts().filter(function (c) {
          return c.memberIds.indexOf(m.id) >= 0;
        }).map(function (c) { return c.title; }) };
    });
  }
  function annualSummary(year) {
    var rows = S.portfolio.filter(function (p) { return !year || p.year === String(year); });
    var byYear = {};
    S.portfolio.forEach(function (p) {
      var y = byYear[p.year] || (byYear[p.year] = { year: p.year, works: 0, reward: 0, exposure: 0, grades: {} });
      y.works += 1; y.reward += num(p.reward); y.exposure += num(p.exposure);
      y.grades[p.grade] = (y.grades[p.grade] || 0) + 1;
    });
    return { year: year ? String(year) : 'all', works: rows.length,
      reward: rows.reduce(function (a, p) { return a + num(p.reward); }, 0),
      exposure: rows.reduce(function (a, p) { return a + num(p.exposure); }, 0),
      byYear: Object.keys(byYear).sort().map(function (y) { return byYear[y]; }),
      brands: Object.keys(S.brands).map(function (k) {
        return { partner: k, count: S.brands[k].count, level: S.brands[k].level, lastAt: S.brands[k].lastAt };
      }).sort(function (a, b) { return b.count - a.count; }) };
  }
  function resume(memberId) {
    return S.portfolio.filter(function (p) {
      return !memberId || p.memberIds.indexOf(memberId) >= 0;
    }).slice().reverse();
  }
  /* 待模擬：純函式試算（不寫存檔）——給定週數與策略，估報酬/疲勞/曝光，
     供之後平衡模擬校準 CONFIG；不宣稱已校準。 */
  function simulate(weeks, strategy) {
    weeks = clamp(weeks | 0, 1, 52);
    var approach = cfg.approaches[strategy] ? strategy : 'standard';
    var mem = {}; MEMBERS.forEach(function (m) { mem[m.id] = 0; });
    var totals = { weeks: weeks, strategy: approach, accepted: 0, reward: 0, exposure: 0, maxFatigue: 0 };
    for (var w = 0; w < weeks; w++) {
      var date = new Date(Date.parse('2026-12-21T00:00:00Z') + w * 604800000)
        .toISOString().slice(0, 10);
      MEMBERS.forEach(function (m) { mem[m.id] = clamp(mem[m.id] - cfg.weeklyRecover, 0, cfg.fatigueCap); });
      currentOffers(date).forEach(function (o) {
        if (o.id === 'rest') return;
        var p = PROFILES[o.id]; if (!p) return;
        var mids = memberIdsOf(o);
        var ap = cfg.approaches[approach];
        if (mids.some(function (id) { return mem[id] + p.fatigue * ap.fatigue >= cfg.fatigueBlock; })) return;
        totals.accepted += 1;
        totals.reward += Math.round(p.reward * ap.reward);
        totals.exposure += Math.round(p.exposure * ap.exposure);
        mids.forEach(function (id) {
          mem[id] = clamp(mem[id] + p.fatigue * ap.fatigue, 0, cfg.fatigueCap);
          totals.maxFatigue = Math.max(totals.maxFatigue, Math.round(mem[id]));
        });
      });
    }
    totals.endFatigue = mem;
    totals.note = '候選數值試算，未校準、未寫入存檔';
    return totals;
  }

  /* 大型企劃結案寫入履歷（2026-12-21）：履歷/年度以本模組 portfolio
     為權威，megaproject 不平行保存真相；以 contractId=企劃 id 冪等。
     不發報酬點/星墨（企劃成果非合約報酬），只記曝光與年度紀事。 */
  function recordExternalWork(o) {
    ensureOwner(); o = o || {};
    if (!o.id || !o.title) return { ok: false, msg: '缺少企劃 id/名稱' };
    if (S.portfolio.some(function (x) { return x.contractId === o.id; }))
      return { ok: true, duplicate: true, msg: '這件企劃已經記入履歷' };
    var now = resolveNow(o.date);
    var memberIds = (Array.isArray(o.memberIds) ? o.memberIds : [])
      .filter(function (id) {
        return MEMBERS.some(function (m) { return m.id === id; }); });
    S.portfolio.push({ contractId: o.id, title: String(o.title),
      partner: String(o.partner || '大型企劃'), memberIds: memberIds,
      year: now.date.slice(0, 4), at: now.date, grade: o.grade || '',
      reward: 0, exposure: Math.max(0, Math.round(Number(o.exposure) || 0)),
      fanFit: Math.max(0, Math.min(100, Math.round(Number(o.fanFit) || 0))),
      career: {}, source: 'megaproject' });
    if (S.portfolio.length > cfg.historyCap)
      S.portfolio = S.portfolio.slice(-cfg.historyCap);
    S.metrics.exposure += Math.max(0, Math.round(Number(o.exposure) || 0));
    S.archive.push(now.date + ' 大型企劃結案記入履歷：' + o.title +
      (o.grade ? '（評級 ' + o.grade + '）' : ''));
    if (S.archive.length > cfg.archiveCap)
      S.archive = S.archive.slice(-cfg.archiveCap);
    save();
    return { ok: true, msg: '已記入履歷與年度紀事' };
  }

  return {
    state: function () { ensureOwner(); return S; },
    recordExternalWork: recordExternalWork,
    config: cfg, evaluate: evaluate, currentOffers: currentOffers,
    ensureWeek: ensureWeek, holdOffer: holdOffer, releaseHold: releaseHold,
    acceptContract: acceptContract, advanceDept: advanceDept,
    workContract: workContract, restMember: restMember,
    completeContract: completeContract, cancelContract: cancelContract,
    schedule: schedule, memberStatus: memberStatus, stage: stage,
    annualSummary: annualSummary, resume: resume, simulate: simulate,
    resolveNow: resolveNow,
    setServerTimeProvider: function (fn) { serverTimeProvider = fn || null; },
    setLedgerAdapter: function (a) { ledgerAdapter = a || null; }
  };
}

var api = { KEY: KEY, CONFIG: CONFIG, PROFILES: PROFILES, MEMBERS: MEMBERS,
  DEPT_NAMES: DEPT_NAMES, defaults: defaults, sanitize: sanitize,
  weekKeyOf: weekKeyOf, memberIdsOf: memberIdsOf, createStore: createStore,
  open: function () {} };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraManagementDeep = api;
if (typeof document === 'undefined') return;

/* ---------- browser layer ---------- */
var store = createStore(global.localStorage);
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
  return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var css = document.createElement('style');
css.textContent = '#amd-panel{position:fixed;inset:0;background:rgba(10,6,28,.72);z-index:99993;display:none;align-items:flex-start;justify-content:center;padding:44px 10px 10px;box-sizing:border-box}' +
  '#amd-card{background:#171031;color:#f2edff;border:1px solid #6b57c9;border-radius:16px;width:min(980px,100%);max-height:calc(100dvh - 64px);overflow:auto;padding:16px;box-sizing:border-box}' +
  '.amd-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.amd-tab{background:#2a1d5c;color:#e8e0ff;border:1px solid #6b57c9;border-radius:999px;padding:8px 14px;cursor:pointer}.amd-tab.on{background:#6b57c9;color:#fff}' +
  '.amd-grid{display:grid;grid-template-columns:1fr;gap:10px}@media(min-width:640px){.amd-grid{grid-template-columns:1fr 1fr}}@media(min-width:1024px){.amd-grid{grid-template-columns:1fr 1fr 1fr}}' +
  '.amd-box{background:#1f1740;border:1px solid #463a7d;border-radius:12px;padding:12px}.amd-muted{color:#b9aede;font-size:14px;line-height:1.6}' +
  '.amd-act{background:#3a2c72;color:#fff;border:1px solid #8a76e8;border-radius:10px;padding:8px 12px;margin:4px 4px 0 0;cursor:pointer;min-height:40px}' +
  '.amd-bar{height:8px;background:#2a1d5c;border-radius:99px;overflow:hidden}.amd-bar i{display:block;height:100%;background:linear-gradient(90deg,#8a76e8,#e8b45a)}';
document.head.appendChild(css);
var panel = document.createElement('div');
panel.id = 'amd-panel'; panel.setAttribute('role', 'dialog');
panel.setAttribute('aria-label', '經紀經營深化');
panel.innerHTML = '<div id="amd-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
  '<h2 style="margin:0">經營深化</h2><button class="amd-act" id="amd-close">關閉</button></div>' +
  '<p class="amd-muted">邀約評估・長期合約・部門流程・履歷年度。休假也是行程，合約跨週不會消失。</p>' +
  '<div class="amd-tabs" id="amd-tabs"></div><div id="amd-body"></div>' +
  '<p class="amd-muted" id="amd-msg" role="status"></p></div>';
document.body.appendChild(panel);
panel.querySelector('#amd-close').onclick = function () { panel.style.display = 'none'; };
panel.addEventListener('click', function (e) { if (e.target === panel) panel.style.display = 'none'; });
var TABS = [['offers', '本週評估'], ['contracts', '合約進行中'], ['schedule', '行程與休息'],
  ['resume', '履歷與年度'], ['ledger', '帳本與部門']];
var cur = 'offers';
function boxes(items) {
  return '<div class="amd-grid">' + items.map(function (x) {
    return '<div class="amd-box"><h4 style="margin:0 0 6px">' + esc(x[0]) + '</h4>' +
      '<p class="amd-muted">' + esc(x[1]) + '</p>' + (x[2] || '') + '</div>';
  }).join('') + '</div>';
}
function msg(t) { panel.querySelector('#amd-msg').textContent = t; }
function render() {
  store.ensureWeek();
  var S = store.state(), st = store.stage();
  var t = panel.querySelector('#amd-tabs'); t.innerHTML = '';
  TABS.forEach(function (x) {
    var b = document.createElement('button');
    b.className = 'amd-tab' + (cur === x[0] ? ' on' : ''); b.textContent = x[1];
    b.onclick = function () { cur = x[0]; render(); }; t.appendChild(b);
  });
  var body = panel.querySelector('#amd-body');
  if (cur === 'offers') {
    body.innerHTML = '<h3>本週邀約評估</h3><p class="amd-muted">目前階段：' + esc(st.name) +
      '（綜合分 ' + st.score + (st.next ? '，距「' + esc(st.next.name) + '」還差 ' + st.next.remain + ' 分' : '，已是最高階段') +
      '）｜曝光 ' + S.metrics.exposure + '・粉絲連結 ' + S.metrics.fanBond +
      '・口碑 ' + S.metrics.reputation + '・累計報酬 ' + S.metrics.revenue + '</p>' +
      boxes(store.currentOffers().map(function (o) {
        var ev = store.evaluate(o.id);
        var acts = ev.locked ? '' :
          [['standard', '標準接下'], ['negotiate', '協商條件'], ['protect-rest', '護休息'], ['push-exposure', '推曝光']]
            .map(function (a) {
              return '<button class="amd-act" data-accept="' + esc(o.id) + '" data-ap="' + a[0] + '">' + a[1] + '</button>';
            }).join('') +
          '<button class="amd-act" data-hold="' + esc(o.id) + '">' + (ev.held ? '放下保留' : '保留跨週') + '</button>';
        return [ev.title + '｜' + ev.members.map(function (m) { return m.name; }).join('、'),
          ev.partner + '・報酬 ' + ev.reward + '・工作 ' + ev.slots + ' 段・疲勞 +' + ev.fatiguePerMember +
          '/人・曝光 +' + ev.exposure + '・粉絲適性 ' + ev.fanFit + '・綜合分 ' + ev.score +
          '・' + ev.verdict + (ev.locked ? '・' + ev.lockReason : '') +
          '・意願：' + ev.members.map(function (m) { return m.name + ' ' + m.willingness; }).join('、') +
          (ev.conflicts.length ? '・衝突：' + ev.conflicts.map(function (c) { return c.title; }).join('、') : ''),
          acts];
      }));
    body.querySelectorAll('[data-accept]').forEach(function (x) {
      x.onclick = function () {
        var r = store.acceptContract(x.dataset.accept, { approach: x.dataset.ap });
        msg(r.msg); render();
      };
    });
    body.querySelectorAll('[data-hold]').forEach(function (x) {
      x.onclick = function () {
        var held = !!store.state().holds[x.dataset.hold];
        msg((held ? store.releaseHold(x.dataset.hold)
                  : store.holdOffer(x.dataset.hold)).msg);
        render();
      };
    });
  } else if (cur === 'contracts') {
    var act = S.contracts.filter(function (c) { return c.status === 'active'; });
    body.innerHTML = '<h3>進行中合約（跨週保留）</h3>' + (act.length ? boxes(act.map(function (c) {
      return [c.title + '｜' + c.slot,
        c.partner + '・報酬 ' + c.reward + '・進度 ' + c.slotsDone + '/' + c.slotsTotal +
        '・部門流程：' + c.pipeline.map(function (s) {
          return (s.done ? '✓' : '○') + s.deptName;
        }).join(' → '),
        '<button class="amd-act" data-dept="' + esc(c.id) + '">推進部門流程</button>' +
        '<button class="amd-act" data-work="' + esc(c.id) + '">推進工作一段</button>' +
        '<button class="amd-act" data-done="' + esc(c.id) + '">結算完成</button>' +
        '<button class="amd-act" data-cancel="' + esc(c.id) + '">取消合約</button>'];
    })) : '<p class="amd-muted">目前沒有進行中的合約。到「本週評估」看看這週的邀約吧。</p>') +
      '<h3>合約歷史</h3><p class="amd-muted">' + esc(S.contracts.filter(function (c) {
        return c.status !== 'active';
      }).slice(-8).map(function (c) {
        return c.title + '（' + (c.status === 'completed' ? '完成・評級 ' + c.grade : '已取消') + '）';
      }).join('；') || '尚無紀錄') + '</p>';
    [['dept', 'advanceDept'], ['work', 'workContract'], ['done', 'completeContract'], ['cancel', 'cancelContract']]
      .forEach(function (pair) {
        body.querySelectorAll('[data-' + pair[0] + ']').forEach(function (x) {
          x.onclick = function () { msg(store[pair[1]](x.dataset[pair[0]]).msg); render(); };
        });
      });
  } else if (cur === 'schedule') {
    body.innerHTML = '<h3>成員狀態</h3>' + boxes(store.memberStatus().map(function (m) {
      return [m.name + (m.needRest ? '（需要休息）' : ''),
        '疲勞 ' + m.fatigue + '/100・意願 ' + m.willingness + '・事業點 ' + m.careerPts +
        '・進行中：' + (m.activeWorks.join('、') || '無'),
        '<div class="amd-bar"><i style="width:' + m.fatigue + '%"></i></div>' +
        '<button class="amd-act" data-rest="' + m.id + '">今天休息</button>'];
    })) + '<button class="amd-act" data-rest="all">全員今天休息</button>' +
      '<h3>行程表</h3>' + boxes(store.schedule().map(function (s) {
        return [s.slot + '｜' + s.title,
          (s.group ? '團體行程（四人）' : '個人行程') + '・進度 ' + s.slotsDone + '/' + s.slotsTotal +
          (s.pipelineLeft.length ? '・待部門：' + s.pipelineLeft.join('、') : '・部門流程完成')];
      }));
    body.querySelectorAll('[data-rest]').forEach(function (x) {
      x.onclick = function () { msg(store.restMember(x.dataset.rest).msg); render(); };
    });
  } else if (cur === 'resume') {
    var ann = store.annualSummary();
    body.innerHTML = '<h3>年度彙總</h3>' + boxes(ann.byYear.map(function (y) {
      return [y.year + ' 年', '作品 ' + y.works + ' 件・報酬 ' + y.reward + '・曝光 ' + y.exposure +
        '・評級 ' + Object.keys(y.grades).map(function (g) { return g + '×' + y.grades[g]; }).join('、')];
    })) + '<h3>品牌關係</h3>' + boxes(ann.brands.map(function (b) {
      return [b.partner, '合作 ' + b.count + ' 次・關係等級 ' + b.level + '・最近 ' + b.lastAt];
    })) + '<h3>作品履歷</h3>' + boxes(store.resume().slice(0, 12).map(function (p) {
      return [p.title + '（' + p.grade + '）',
        p.at + '・' + p.partner + '・' + p.memberIds.map(function (id) {
          return (MEMBERS.filter(function (m) { return m.id === id; })[0] || {}).name || id;
        }).join('、') + '・報酬 ' + p.reward + '・曝光 +' + p.exposure];
    }));
    if (!ann.byYear.length)
      body.innerHTML += '<p class="amd-muted">還沒有完成的作品。完成第一份合約後，履歷會從這裡開始累積。</p>';
  } else {
    var now = store.resolveNow();
    body.innerHTML = '<h3>帳本（冪等）</h3><p class="amd-muted">時間來源：' +
      (now.source === 'server' ? '伺服器時間（權威）' : '本機台北時間（伺服器介面預留，未接）') +
      '・累計報酬 ' + S.metrics.revenue + '（公司報酬點，不碰星墨與抽卡）</p>' +
      boxes(S.ledger.slice(-12).reverse().map(function (e) {
        return [e.at + '｜' + e.kind, e.note + (e.amount ? '・+' + e.amount : '')];
      })) + '<h3>經營紀事</h3><p class="amd-muted">' +
      esc(S.archive.slice(-8).join('；') || '尚無紀錄') + '</p>';
  }
}
function openPanel() { cur = 'offers'; panel.style.display = 'flex'; render(); }
function inject() {
  if (document.getElementById('amd-entry')) return;
  var host = document.getElementById('ab3-tabs'); if (!host) return;
  var b = document.createElement('button');
  b.id = 'amd-entry'; b.className = 'ab3-tab'; b.textContent = '經營深化';
  b.onclick = openPanel; host.appendChild(b);
}
var q = false;
new MutationObserver(function () {
  if (q) return; q = true; setTimeout(function () { q = false; inject(); }, 400);
}).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', inject);
setTimeout(inject, 1000);
api.open = openPanel;
api.store = store;
})(typeof window !== 'undefined' ? window : globalThis);
