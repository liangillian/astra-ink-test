/* ASTRA:INK Story Studio 本機草稿核心（test only, 2026-12-21 任務C）。
   純邏輯、node 可測，studio.html 與測試共用同一份，避免頁面與測試各寫一套。
   邊界（不自動發布）：
   - 本機狀態只有 DRAFT / SELF_CHECKED / PENDING_PRODUCER /
     RETURNED_FOR_REVISION；CANON_APPROVED / PUBLISHED 不存在於本機
     狀態機，任何來源（AI 生成、匯入 JSON、手改）夾帶都一律降回 DRAFT。
   - AI 生成草稿入庫強制 DRAFT＋清空自檢/分數/待批准標記，須重新走
     自檢與複審；AI 不能自己勾自檢、不能自己送批准。
   - 送「待蓮批准」須自檢全勾＋自檢分數>=85＋Gemini 複審分數>=85
     （分數須實際記錄；未跑複審＝擋下，不以自評代替）。
   - 版本歷史 append-only：儲存內容有變才加一版快照；還原舊版是
     新增一個版本，不覆寫歷史，還原後回到 DRAFT 重新審查。
   不連雲端、不呼叫付費 AI、不碰玩家存檔。 */
(function (global) {
'use strict';

var STATES = ['DRAFT', 'SELF_CHECKED', 'PENDING_PRODUCER', 'RETURNED_FOR_REVISION'];
/* 本機允許的流轉；刻意沒有 CANON_APPROVED / PUBLISHED 的任何入口。 */
var TRANSITIONS = {
  DRAFT: ['DRAFT', 'SELF_CHECKED', 'RETURNED_FOR_REVISION'],
  SELF_CHECKED: ['SELF_CHECKED', 'DRAFT', 'PENDING_PRODUCER', 'RETURNED_FOR_REVISION'],
  PENDING_PRODUCER: ['PENDING_PRODUCER', 'RETURNED_FOR_REVISION'],
  RETURNED_FOR_REVISION: ['RETURNED_FOR_REVISION', 'DRAFT', 'SELF_CHECKED']
};
var SELF_CHECK_COUNT = 8;
var SCORE_MIN = 85;
var HISTORY_CAP = 30; /* 只上限「未 pinned 的一般草稿版」數量，見 trimHistory */
var AUDIT_CAP = 50;
/* pinned 版本種類：canon（正史定版）/ published（已發布）/ reviewed
   （通過獨立複審送批准的版本）。pinned 版永久保留，永不因 HISTORY_CAP
   被裁掉；只能由本機 pinVersion() 流程標記，外部匯入宣稱一律不信任。 */
var PIN_KINDS = ['reviewed', 'published', 'canon']; /* 依保留等級遞增 */

function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function wordCount(body) { return String(body || '').replace(/\s/g, '').length; }
/* FNV-1a 32bit，僅供版本去重/辨識，不是安全雜湊。 */
function hashBody(body) {
  var s = String(body || ''), h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h * 0x01000193) >>> 0;
  }
  return ('0000000' + h.toString(16)).slice(-8);
}
function nowIso(at) {
  var d = at ? new Date(at) : new Date();
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}
function audit(draft, action, detail, at) {
  if (!Array.isArray(draft.audit)) draft.audit = [];
  draft.audit.push({ action: action, detail: String(detail || ''), at: nowIso(at) });
  if (draft.audit.length > AUDIT_CAP) draft.audit = draft.audit.slice(-AUDIT_CAP);
}
/* 生成來源分標（2026-12-21 交付準備C）：real-ai 須 origin=ai＋已知
   provider＋model＋server runId＋非範本骨架，四者缺一即 ai-unverified；
   明確 simulation/範本一律 simulation，永不冒充真生成。外部匯入宣稱
   real-ai 也會在此重算（欄位不齊即降級）；欄位齊全的本機宣稱仍須後端
   attestation/批准才可發布，見 runtime publishCanon。 */
var KNOWN_PROVIDERS = ['cloudflare', 'gemini-review', 'openrouter-free',
  'groq-free'];
var TEMPLATE_RE = /本機範本骨架|（開場敘述待寫）|localTemplate/i;
function classifyProvenance(d) {
  d = isObj(d) ? d : {};
  var origin = String(d.origin || '');
  if (d.simulation === true || origin === 'simulation' ||
      origin === 'local-template' || TEMPLATE_RE.test(String(d.body || '')))
    return 'simulation';
  if (origin !== 'ai') return origin === 'human' || !origin ? 'human' : 'ai-unverified';
  if (KNOWN_PROVIDERS.indexOf(String(d.provider || '')) >= 0 &&
      String(d.model || '').trim() && String(d.runId || '').trim() &&
      String(d.body || '').trim())
    return 'real-ai';
  return 'ai-unverified';
}
function scoreOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  var n = Number(v);
  return (isFinite(n) && n >= 0 && n <= 100) ? n : null;
}

/* 把任何來源的草稿正規化成本機安全形狀：狀態不在本機狀態機內一律
   DRAFT；PENDING_PRODUCER 只能由 transition() 在本機產生，外部帶入
   的 pendingApproval / PENDING_PRODUCER 一律清除，防匯入檔繞過審查。 */
function sanitizeDraft(raw, opts) {
  opts = opts || {};
  var d = isObj(raw) ? raw : {};
  var state = STATES.indexOf(d.status) >= 0 ? d.status : 'DRAFT';
  if (!opts.keepLocalState && state === 'PENDING_PRODUCER') state = 'DRAFT';
  if (!opts.keepLocalState && state === 'SELF_CHECKED') state = 'DRAFT';
  var out = {
    id: typeof d.id === 'string' && d.id ? d.id
      : 'draft-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    title: String(d.title || ''),
    chapterUid: String(d.chapterUid || ''),
    version: Math.max(1, parseInt(d.version, 10) || 1),
    status: state,
    pendingApproval: state === 'PENDING_PRODUCER',
    body: String(d.body || ''),
    origin: (function () {
      var mode = classifyProvenance(d);
      return mode === 'simulation' ? 'simulation'
        : (mode === 'human' ? 'human' : 'ai');
    })(),
    generationMode: classifyProvenance(d),
    provider: String(d.provider || '') || null,
    model: String(d.model || '') || null,
    runId: String(d.runId || '') || null,
    ownerId: String(d.ownerId || '') || null,
    worldlineId: String(d.worldlineId || '') || null,
    selfCheck: {},
    selfScore: opts.keepLocalState ? scoreOrNull(d.selfScore) : null,
    geminiScore: opts.keepLocalState ? scoreOrNull(d.geminiScore) : null,
    history: [],
    audit: [],
    createdAt: Number(d.createdAt) || Date.now(),
    updatedAt: Number(d.updatedAt) || Date.now()
  };
  if (opts.keepLocalState && isObj(d.selfCheck)) {
    for (var i = 0; i < SELF_CHECK_COUNT; i++)
      if (d.selfCheck[i]) out.selfCheck[i] = true;
  }
  if (Array.isArray(d.history)) {
    var claimedPin = false;
    out.history = trimHistory(d.history.filter(isObj).map(function (h) {
      /* pinned 只認本機標記流程（keepLocalState 的本機/製作人雲端存檔）；
         外部匯入宣稱 canon/published/reviewed 一律 unpin，不信任。 */
      var pinned = !!opts.keepLocalState && !!h.pinned &&
        PIN_KINDS.indexOf(h.kind) >= 0;
      if (!opts.keepLocalState && (h.pinned || PIN_KINDS.indexOf(h.kind) >= 0))
        claimedPin = true;
      return {
        version: Math.max(1, parseInt(h.version, 10) || 1),
        title: String(h.title || ''), body: String(h.body || ''),
        hash: typeof h.hash === 'string' ? h.hash : hashBody(h.body),
        wordCount: wordCount(h.body), at: String(h.at || ''),
        pinned: pinned, kind: pinned ? h.kind : null,
        pinnedBy: pinned ? String(h.pinnedBy || '') : '',
        pinnedAt: pinned ? String(h.pinnedAt || '') : ''
      };
    }));
    if (claimedPin) out._unpinnedOnImport = true;
  }
  if (Array.isArray(d.audit)) {
    out.audit = d.audit.filter(isObj).slice(-AUDIT_CAP).map(function (a) {
      return { action: String(a.action || ''), detail: String(a.detail || ''),
               at: String(a.at || '') };
    });
  }
  if (out._unpinnedOnImport) {
    delete out._unpinnedOnImport;
    audit(out, 'import-unpin',
      '外部匯入宣稱 pinned/canon/published 不信任，已全部 unpin');
  }
  return out;
}

/* 版本裁剪：pinned 版全部保留（永久），未 pinned 一般草稿版只留最新
   HISTORY_CAP 版。保持原順序。canon/已發布/已複審版永不因上限消失。 */
function trimHistory(history) {
  var unpinned = history.filter(function (h) { return !h.pinned; });
  if (unpinned.length <= HISTORY_CAP) return history.slice();
  var drop = {};
  unpinned.slice(0, unpinned.length - HISTORY_CAP).forEach(function (h) {
    drop[h.version + ':' + h.hash] = true;
  });
  return history.filter(function (h) {
    return h.pinned || !drop[h.version + ':' + h.hash];
  });
}
function sanitizeImport(arr) {
  if (!Array.isArray(arr)) return null;
  return arr.map(function (d) {
    var out = sanitizeDraft(d);
    audit(out, 'import', '匯入一律降回 DRAFT，待批准/分數不沿用');
    return out;
  });
}

/* AI 生成草稿入庫閘門：不論 payload 宣稱什麼狀態/分數/發布旗標，
   一律 DRAFT、清空自檢與分數，留 audit。來源照實分標：範本/模擬標
   simulation（origin 不再冒充 ai）、證據齊全標 real-ai、其餘
   ai-unverified；只有 real-ai 可進排程/發布路徑。 */
function ingestAiDraft(payload, at) {
  var p = isObj(payload) ? payload : {};
  var mode = classifyProvenance(
    Object.assign({}, p, { origin: p.origin || 'ai' }));
  var d = sanitizeDraft({
    title: p.title, chapterUid: p.chapterUid, version: 1,
    status: 'DRAFT', body: p.body,
    origin: mode === 'simulation' ? 'simulation' : 'ai',
    simulation: p.simulation === true,
    provider: p.provider, model: p.model, runId: p.runId,
    ownerId: p.ownerId, worldlineId: p.worldlineId
  });
  d.status = 'DRAFT'; d.pendingApproval = false;
  d.selfCheck = {}; d.selfScore = null; d.geminiScore = null;
  audit(d, 'ai-ingest', '生成草稿入庫（' + d.generationMode +
    '），強制 DRAFT，未自動發布', at);
  return d;
}

function selfCheckDone(draft) {
  if (!isObj(draft) || !isObj(draft.selfCheck)) return false;
  for (var i = 0; i < SELF_CHECK_COUNT; i++)
    if (!draft.selfCheck[i]) return false;
  return true;
}

/* 狀態流轉。ctx: {selfScore, geminiScore, geminiNote}
   回 {ok:true, draft} 或 {ok:false, reason}；失敗不改 draft。 */
function transition(draft, to, ctx, at) {
  ctx = ctx || {};
  if (!isObj(draft)) return { ok: false, reason: '沒有草稿' };
  var from = STATES.indexOf(draft.status) >= 0 ? draft.status : 'DRAFT';
  if (STATES.indexOf(to) < 0)
    return { ok: false, reason: '本機不允許的狀態：' + to + '（批准/發布不在本頁）' };
  if ((TRANSITIONS[from] || []).indexOf(to) < 0)
    return { ok: false, reason: '不能從 ' + from + ' 直接到 ' + to };
  if (to === 'SELF_CHECKED' || to === 'PENDING_PRODUCER') {
    if (!wordCount(draft.body))
      return { ok: false, reason: '正文是空的，不能送審' };
    if (!selfCheckDone(draft))
      return { ok: false, reason: '自檢清單還沒全勾' };
  }
  if (to === 'PENDING_PRODUCER') {
    var selfScore = scoreOrNull(
      ctx.selfScore !== undefined ? ctx.selfScore : draft.selfScore);
    var geminiScore = scoreOrNull(
      ctx.geminiScore !== undefined ? ctx.geminiScore : draft.geminiScore);
    if (selfScore === null || selfScore < SCORE_MIN)
      return { ok: false, reason: '自檢分數未達 ' + SCORE_MIN + '（須記錄實際分數）' };
    if (geminiScore === null)
      return { ok: false, reason: 'Gemini 複審尚未完成' +
        (ctx.geminiNote ? '（' + ctx.geminiNote + '）' : '') +
        '，不以自評代替，不能送待批准' };
    if (geminiScore < SCORE_MIN)
      return { ok: false, reason: 'Gemini 複審 ' + geminiScore +
        ' 未達 ' + SCORE_MIN + '，退回修正重審' };
    draft.selfScore = selfScore;
    draft.geminiScore = geminiScore;
  }
  draft.status = to;
  draft.pendingApproval = to === 'PENDING_PRODUCER';
  if (to === 'RETURNED_FOR_REVISION' || to === 'DRAFT') {
    /* 退回/重開審查：舊分數不沿用到新一輪，避免改完沿用舊複審分。 */
    if (from !== to) { draft.selfScore = null; draft.geminiScore = null; }
  }
  draft.updatedAt = Date.now();
  audit(draft, 'transition', from + ' -> ' + to, at);
  return { ok: true, draft: draft };
}

/* 儲存快照：內容（hash）與最新歷史不同才 append 一版；
   version 欄位同步為歷史版號。回 {added, version}。 */
function snapshotVersion(draft, at) {
  if (!isObj(draft)) return { added: false, version: 0 };
  if (!Array.isArray(draft.history)) draft.history = [];
  var hash = hashBody(draft.body);
  var last = draft.history[draft.history.length - 1];
  if (last && last.hash === hash) {
    draft.version = last.version;
    return { added: false, version: last.version };
  }
  var version = (last ? last.version : 0) + 1;
  draft.history.push({
    version: version, title: String(draft.title || ''),
    body: String(draft.body || ''), hash: hash,
    wordCount: wordCount(draft.body), at: nowIso(at),
    pinned: false, kind: null, pinnedBy: '', pinnedAt: ''
  });
  draft.history = trimHistory(draft.history);
  draft.version = version;
  audit(draft, 'snapshot', 'v' + version + '（' + wordCount(draft.body) + '字）', at);
  return { added: true, version: version };
}

/* 還原舊版：不覆寫歷史，把舊內容寫回正文並 snapshot 成新版本，
   狀態回 DRAFT、自檢與分數清空，重新走審查。 */
function restoreVersion(draft, version, at) {
  if (!isObj(draft) || !Array.isArray(draft.history))
    return { ok: false, reason: '沒有版本歷史' };
  var target = null;
  draft.history.forEach(function (h) { if (h.version === version) target = h; });
  if (!target) return { ok: false, reason: '找不到 v' + version };
  draft.title = target.title;
  draft.body = target.body;
  draft.status = 'DRAFT';
  draft.pendingApproval = false;
  draft.selfCheck = {}; draft.selfScore = null; draft.geminiScore = null;
  var snap = snapshotVersion(draft, at);
  /* 若還原內容與最新版相同，snapshot 不新增；仍強制記 audit。 */
  audit(draft, 'restore', '還原 v' + version + ' 為目前內容（新版 v' +
    snap.version + '），回到 DRAFT 重新審查', at);
  draft.updatedAt = Date.now();
  return { ok: true, draft: draft, version: snap.version };
}

/* 本機標記 pinned（永久保留）。kind: canon/published/reviewed。
   canon/published 是製作人定版行為，須具名人工，AI/自審標記拒絕；
   reviewed 由複審流程以審查者名義標記。沒有 unpin：pinned 不可撤銷，
   只能升級 kind（reviewed -> published/canon）。 */
function pinVersion(draft, version, kind, by, at) {
  if (!isObj(draft) || !Array.isArray(draft.history))
    return { ok: false, reason: '沒有版本歷史' };
  if (PIN_KINDS.indexOf(kind) < 0)
    return { ok: false, reason: 'pinned kind 須為 ' + PIN_KINDS.join('/') };
  var who = String(by || '').trim();
  if (!who || /^(ai|self|auto|system)$/i.test(who))
    return { ok: false, reason: 'pin 須具名（製作人/審查者），不能匿名或自標' };
  var target = null;
  draft.history.forEach(function (h) { if (h.version === version) target = h; });
  if (!target) return { ok: false, reason: '找不到 v' + version };
  if (target.pinned && PIN_KINDS.indexOf(kind) < PIN_KINDS.indexOf(target.kind))
    return { ok: false, reason: 'v' + version + ' 已 pin 為 ' + target.kind +
      '，不可降級' };
  target.pinned = true; target.kind = kind;
  target.pinnedBy = who; target.pinnedAt = nowIso(at);
  audit(draft, 'pin', 'v' + version + ' pin=' + kind + ' by ' + who, at);
  return { ok: true, entry: target };
}

var api = {
  STATES: STATES, TRANSITIONS: TRANSITIONS,
  SELF_CHECK_COUNT: SELF_CHECK_COUNT, SCORE_MIN: SCORE_MIN,
  HISTORY_CAP: HISTORY_CAP, PIN_KINDS: PIN_KINDS,
  wordCount: wordCount, hashBody: hashBody,
  sanitizeDraft: sanitizeDraft, sanitizeImport: sanitizeImport,
  ingestAiDraft: ingestAiDraft, selfCheckDone: selfCheckDone,
  transition: transition, snapshotVersion: snapshotVersion,
  restoreVersion: restoreVersion, pinVersion: pinVersion,
  trimHistory: trimHistory, classifyProvenance: classifyProvenance,
  KNOWN_PROVIDERS: KNOWN_PROVIDERS
};
global.AstraStudioCore = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
